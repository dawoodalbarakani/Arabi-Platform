import { normalizeArabic, normalizeArabicRoot } from './normalize';

export interface MorphQueryAnalysis {
  raw: string;
  cleanKey: string;
  isExplicitRoot: boolean;
  explicitRootCompact: string | null;
  candidateRoots: string[];
  detectedPrefixes: string[];
  detectedSuffixes: string[];
}

const ARABIC_LETTERS_ONLY = /^[\u0621-\u064A\s\-ـ]+$/;

const COMMON_PREFIXES = [
  'وال',
  'فال',
  'بال',
  'كال',
  'لل',
  'ال',
  'است',
  'مست',
  'مت',
  'تت',
  'ان',
  'من',
  'م',
  'ت',
  'ي',
  'ن',
  'أ',
  'ا',
];

const COMMON_SUFFIXES = ['ات', 'ون', 'ين', 'ان', 'تان', 'تين', 'ية', 'ي', 'ة', 'ه', 'ها', 'هم', 'كم'];

function normalizeWeakLetter(ch: string): string {
  if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ى') return 'ا';
  if (ch === 'ؤ' || ch === 'ئ') return 'ء';
  return ch;
}

/**
 * Extracts deterministic morphological root candidates from any Arabic search query
 * (supports explicit spaced/hyphenated roots like "ك ت ب" as well as derived nouns/verbs like "مكتبة" or "بيان").
 */
export function analyzeArabicMorphQuery(rawInput: string): MorphQueryAnalysis {
  const raw = rawInput.trim();
  const cleanKey = normalizeArabic(raw, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: true,
    normalizeHamza: false,
    normalizeYa: true,
    normalizeTaMarbuta: false,
  });

  if (!raw || !ARABIC_LETTERS_ONLY.test(cleanKey.replace(/[^\u0621-\u064A\s\-]/g, ''))) {
    return {
      raw,
      cleanKey,
      isExplicitRoot: false,
      explicitRootCompact: null,
      candidateRoots: [],
      detectedPrefixes: [],
      detectedSuffixes: [],
    };
  }

  // Detect explicit spaced or hyphenated root e.g. "ك ت ب" or "ب-ي-ن"
  const tokens = cleanKey.split(/[\s\-]+/).filter(Boolean);
  const isSpacedRoot =
    tokens.length >= 2 &&
    tokens.length <= 4 &&
    tokens.every((t) => Array.from(t).length === 1);

  if (isSpacedRoot) {
    const compact = normalizeArabicRoot(cleanKey).compact;
    return {
      raw,
      cleanKey,
      isExplicitRoot: true,
      explicitRootCompact: compact,
      candidateRoots: compact.length >= 2 ? [compact] : [],
      detectedPrefixes: [],
      detectedSuffixes: [],
    };
  }

  const singleWord = tokens[0] ?? '';
  const candidates = new Set<string>();
  const detectedPrefixes = new Set<string>();
  const detectedSuffixes = new Set<string>();

  if (singleWord.length >= 3 && singleWord.length <= 4) {
    candidates.add(Array.from(singleWord).map(normalizeWeakLetter).join(''));
  }

  // Build stem variations by stripping common Arabic affixes
  const stems = new Set<string>([singleWord]);
  for (const pre of COMMON_PREFIXES) {
    if (singleWord.startsWith(pre) && singleWord.length - pre.length >= 3) {
      stems.add(singleWord.slice(pre.length));
      detectedPrefixes.add(pre);
    }
  }

  const afterPrefix = Array.from(stems);
  for (const s of afterPrefix) {
    for (const suf of COMMON_SUFFIXES) {
      if (s.endsWith(suf) && s.length - suf.length >= 3) {
        stems.add(s.slice(0, s.length - suf.length));
        detectedSuffixes.add(suf);
      }
    }
  }

  for (const stem of stems) {
    const chars = Array.from(stem).map(normalizeWeakLetter);
    if (chars.length === 3) {
      candidates.add(chars.join(''));
      // Hollow middle weak alif alternation: "بيان" -> "بين" / "بون", "قال" -> "قول" / "قيل"
      if (chars[1] === 'ا') {
        candidates.add(`${chars[0]}و${chars[2]}`);
        candidates.add(`${chars[0]}ي${chars[2]}`);
      }
    } else if (chars.length === 4) {
      // Remove common Arabic infixes: ا (فَاعِل / فَعَال), ت (اِفْتَعَل), و (مَفْعُول), ي (فَعِيل)
      if (chars[1] === 'ا' || chars[1] === 'و' || chars[1] === 'ي' || chars[1] === 'ت') {
        candidates.add(`${chars[0]}${chars[2]}${chars[3]}`);
      }
      if (chars[2] === 'ا' || chars[2] === 'و' || chars[2] === 'ي') {
        const tri = `${chars[0]}${chars[1]}${chars[3]}`;
        candidates.add(tri);
        if (chars[2] === 'ا') {
          candidates.add(`${chars[0]}${chars[1]}و`);
          candidates.add(`${chars[0]}${chars[1]}ي`);
        }
      }
      if (chars[0] === 'م' || chars[0] === 'ت' || chars[0] === 'ا') {
        candidates.add(`${chars[1]}${chars[2]}${chars[3]}`);
      }
      // Quadriliteral candidate itself
      candidates.add(chars.join(''));
    } else if (chars.length === 5) {
      // Patterns like تَفْعِيل / اِسْتِفْعَال / مُفَاعَلَة stems
      if (chars[0] === 'ا' && chars[2] === 'ت') {
        candidates.add(`${chars[1]}${chars[3]}${chars[4]}`);
      }
      if (chars[0] === 'ت' && chars[3] === 'ي') {
        candidates.add(`${chars[1]}${chars[2]}${chars[4]}`);
      }
      if ((chars[0] === 'م' || chars[0] === 'ت') && (chars[2] === 'ا' || chars[2] === 'و' || chars[2] === 'ي')) {
        candidates.add(`${chars[1]}${chars[3]}${chars[4]}`);
      }
    }
  }

  return {
    raw,
    cleanKey,
    isExplicitRoot: false,
    explicitRootCompact: null,
    candidateRoots: Array.from(candidates).filter((c) => c.length >= 3 && c.length <= 4).slice(0, 10),
    detectedPrefixes: Array.from(detectedPrefixes),
    detectedSuffixes: Array.from(detectedSuffixes),
  };
}
