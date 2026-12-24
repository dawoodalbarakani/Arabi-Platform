/**
 * ACL Arabic Text Processing Module (Deterministic, Search-Oriented)
 *
 * Scientific Principle (ACL-EDITORIAL-001 §4 & ACL-DATA-001 §7):
 * NEVER overwrite or mutate the original Arabic source text.
 * Always maintain three distinct layers:
 *   1. original: exact editorial / source string (diacritics, hamza, tatweel intact)
 *   2. conservative search key: strips diacritics & tatweel only; preserves hamza, ta marbuta, alif maqsura
 *   3. extended search key: optional fuzzy/variant normalization for retrieval only (labeled approximate)
 */

export interface ArabicNormalizationOptions {
  stripDiacritics?: boolean;
  stripTatweel?: boolean;
  normalizeAlef?: boolean;
  normalizeHamza?: boolean;
  normalizeYa?: boolean;
  normalizeTaMarbuta?: boolean;
  trimCollapseSpaces?: boolean;
}

export interface ThreeTierArabicText {
  original: string;
  conservative: string;
  extended: string;
}

// Unicode ranges for Arabic diacritics (harakat, shadda, sukun, tanwin, superscript alef, Quranic marks)
const ARABIC_DIACRITICS_REGEX =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g;

// Tatweel / kashida (ـ)
const TATWEEL_REGEX = /\u0640/g;

// Alef variants (أ إ آ ٱ → ا)
const ALEF_VARIANTS_REGEX = /[\u0622\u0623\u0625\u0671]/g;

// Hamza carriers (ؤ ئ → ء when requested for extended search)
const HAMZA_CARRIERS_REGEX = /[\u0624\u0626]/g;

// Alif Maqsura (ى → ي)
const ALIF_MAQSURA_REGEX = /\u0649/g;

// Ta Marbuta (ة → ه) — ONLY for optional extended search, NEVER conservative or original
const TA_MARBUTA_REGEX = /\u0629/g;

export function stripArabicDiacritics(input: string): string {
  return input.replace(ARABIC_DIACRITICS_REGEX, '');
}

export function stripTatweel(input: string): string {
  return input.replace(TATWEEL_REGEX, '');
}

export function normalizeArabic(
  input: string,
  options: ArabicNormalizationOptions = {}
): string {
  const {
    stripDiacritics = true,
    stripTatweel: removeTatweel = true,
    normalizeAlef = false,
    normalizeHamza = false,
    normalizeYa = false,
    normalizeTaMarbuta = false,
    trimCollapseSpaces = true,
  } = options;

  let out = input;

  if (stripDiacritics) {
    out = stripArabicDiacritics(out);
  }
  if (removeTatweel) {
    out = stripTatweel(out);
  }
  if (normalizeAlef) {
    out = out.replace(ALEF_VARIANTS_REGEX, '\u0627');
  }
  if (normalizeHamza) {
    out = out.replace(HAMZA_CARRIERS_REGEX, '\u0621');
  }
  if (normalizeYa) {
    out = out.replace(ALIF_MAQSURA_REGEX, '\u064A');
  }
  if (normalizeTaMarbuta) {
    out = out.replace(TA_MARBUTA_REGEX, '\u0647');
  }
  if (trimCollapseSpaces) {
    out = out.replace(/\s+/g, ' ').trim();
  }

  return out;
}

/**
 * Produces the three ACL-mandated representations without mutating the source string.
 */
export function buildArabicSearchKeys(original: string): ThreeTierArabicText {
  const conservative = normalizeArabic(original, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: false,
    normalizeHamza: false,
    normalizeYa: false,
    normalizeTaMarbuta: false,
  });

  const extended = normalizeArabic(original, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: true,
    normalizeHamza: true,
    normalizeYa: true,
    normalizeTaMarbuta: true,
  });

  return {
    original,
    conservative: conservative || original.trim(),
    extended: extended || conservative || original.trim(),
  };
}

/**
 * Normalizes an Arabic root input (e.g. "كتب", "ك-ت-ب", "ك ت ب") into canonical spaced form "ك ت ب"
 * and a compact search key "كتب".
 */
export function normalizeArabicRoot(rawRoot: string): {
  display: string;
  compact: string;
  rootType: 'consonantal' | 'quadriliteral' | 'extended';
} {
  const cleaned = normalizeArabic(rawRoot, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: true,
    normalizeHamza: false,
    normalizeYa: false,
    normalizeTaMarbuta: false,
  }).replace(/[-ـ_.,/\\|]+/g, ' ');

  const letters = Array.from(cleaned.replace(/\s+/g, ''));
  const display = letters.join(' ');
  const compact = letters.join('');

  let rootType: 'consonantal' | 'quadriliteral' | 'extended' = 'consonantal';
  if (letters.length === 4) {
    rootType = 'quadriliteral';
  } else if (letters.length > 4) {
    rootType = 'extended';
  }

  return { display, compact, rootType };
}

/**
 * Returns the first normalized Arabic base letter for alphabetical browsing.
 */
export function getArabicIndexLetter(text: string): string {
  const ext = normalizeArabic(text, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: true,
    normalizeYa: true,
  });
  const chars = Array.from(ext.trim());
  if (chars.length === 0) return 'أ';
  const first = chars[0];
  if (first === 'ا') return 'أ';
  return first;
}

export const ARABIC_ALPHABET = [
  'أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ',
  'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق',
  'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
] as const;

/**
 * Safely escapes user input for SQLite FTS5 MATCH prefix queries.
 */
export function buildFtsPrefixQuery(raw: string): string {
  const sanitized = raw
    .replace(/["'*():^+\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!sanitized) return '';
  return sanitized
    .split(' ')
    .filter((tok) => tok.length > 0)
    .map((tok) => `"${tok}"*`)
    .join(' AND ');
}

/**
 * Computes Levenshtein edit distance for fuzzy fallback ranking.
 */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export type SearchMatchMode =
  | 'exact_original'
  | 'exact_conservative'
  | 'exact_extended'
  | 'prefix'
  | 'contains'
  | 'root'
  | 'fuzzy'
  | 'definition';
