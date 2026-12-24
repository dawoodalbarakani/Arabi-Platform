/**
 * Classical Arabic Phonetic Segmentation & Prosodic Analysis Engine
 * Pure TypeScript module (zero browser dependencies) for unit testing and reuse.
 *
 * Scientific note: Produces structured phonetic/syllabic approximations for
 * educational recitation simulation — never presented as attested audio evidence.
 */

export type RecitationStyle = 'classical' | 'standard' | 'syllable';

export type SyllableWeight = 'short' | 'long' | 'overlong';

export interface MakhrajInfo {
  id: string;
  labelAr: string;
  labelEn: string;
  isEmphatic?: boolean;
  isGuttural?: boolean;
  consonantClass: 'stop' | 'fricative' | 'affricate' | 'nasal' | 'liquid' | 'glide' | 'other';
  ipa: string;
  latin: string;
}

export interface VowelInfo {
  code: 'fatha' | 'kasra' | 'damma' | 'sukun' | 'fathatan' | 'kasratan' | 'dammatan' | 'long_a' | 'long_i' | 'long_u' | 'none';
  labelAr: string;
  labelEn: string;
  ipa: string;
  latin: string;
  formants: [number, number, number]; // [F1, F2, F3] Hz for acoustic simulation
  isLong: boolean;
}

export interface PhoneticSegment {
  id: string;
  index: number;
  text: string;
  baseLetter: string;
  hasShadda: boolean;
  vowel: VowelInfo;
  makhraj: MakhrajInfo;
  weight: SyllableWeight;
  weightLabelAr: string;
  weightLabelEn: string;
  ipa: string;
  latin: string;
  durationMs: number;
  startMs: number;
  pauseAfterMs: number;
  stress: number; // 0.0 – 1.0
  pitchMultiplier: number; // prosodic contour relative to base pitch
}

export interface PronunciationPlan {
  originalText: string;
  cleanedText: string;
  style: RecitationStyle;
  segments: PhoneticSegment[];
  totalDurationMs: number;
  ipaCombined: string;
  latinCombined: string;
  letterCount: number;
  shortCount: number;
  longCount: number;
  overlongCount: number;
}

const HARAKAT_FATHA = '\u064E';
const HARAKAT_DAMMA = '\u064F';
const HARAKAT_KASRA = '\u0650';
const HARAKAT_SUKUN = '\u0652';
const HARAKAT_SHADDA = '\u0651';
const HARAKAT_FATHATAN = '\u064B';
const HARAKAT_DAMMATAN = '\u064C';
const HARAKAT_KASRATAN = '\u064D';
const HARAKAT_DAGGER_ALIF = '\u0670';
const HARAKAT_MADDA = '\u0653';
const TATWEEL = '\u0640';

const COMBINING_MARKS = new Set([
  HARAKAT_FATHA,
  HARAKAT_DAMMA,
  HARAKAT_KASRA,
  HARAKAT_SUKUN,
  HARAKAT_SHADDA,
  HARAKAT_FATHATAN,
  HARAKAT_DAMMATAN,
  HARAKAT_KASRATAN,
  HARAKAT_DAGGER_ALIF,
  HARAKAT_MADDA,
  '\u0654',
  '\u0655',
]);

export const ARABIC_MAKHARIJ: Record<string, MakhrajInfo> = {
  'ء': { id: 'hamza', labelAr: 'أقصى الحلق (همزة)', labelEn: 'Glottal stop', isGuttural: true, consonantClass: 'stop', ipa: 'ʔ', latin: 'ʾ' },
  'أ': { id: 'hamza', labelAr: 'أقصى الحلق (همزة)', labelEn: 'Glottal stop', isGuttural: true, consonantClass: 'stop', ipa: 'ʔ', latin: 'ʾ' },
  'إ': { id: 'hamza', labelAr: 'أقصى الحلق (همزة)', labelEn: 'Glottal stop', isGuttural: true, consonantClass: 'stop', ipa: 'ʔ', latin: 'ʾ' },
  'آ': { id: 'hamza_madd', labelAr: 'أقصى الحلق مع مدّ', labelEn: 'Glottal + long /aː/', isGuttural: true, consonantClass: 'stop', ipa: 'ʔaː', latin: 'ʾā' },
  'ؤ': { id: 'hamza', labelAr: 'أقصى الحلق (همزة)', labelEn: 'Glottal stop', isGuttural: true, consonantClass: 'stop', ipa: 'ʔ', latin: 'ʾ' },
  'ئ': { id: 'hamza', labelAr: 'أقصى الحلق (همزة)', labelEn: 'Glottal stop', isGuttural: true, consonantClass: 'stop', ipa: 'ʔ', latin: 'ʾ' },
  'ا': { id: 'jawf_a', labelAr: 'الجوف (حرف مدّ)', labelEn: 'Open vocal tract (long ā)', consonantClass: 'glide', ipa: 'aː', latin: 'ā' },
  'ى': { id: 'jawf_a', labelAr: 'الجوف (ألف مقصورة)', labelEn: 'Open vocal tract (ā)', consonantClass: 'glide', ipa: 'aː', latin: 'ā' },
  'ب': { id: 'bilabial', labelAr: 'الشفتان', labelEn: 'Bilabial', consonantClass: 'stop', ipa: 'b', latin: 'b' },
  'ت': { id: 'alveolar', labelAr: 'طرف اللسان وأصول الثنايا', labelEn: 'Denti-alveolar', consonantClass: 'stop', ipa: 't', latin: 't' },
  'ث': { id: 'interdental', labelAr: 'طرف اللسان مع أطراف الثنايا', labelEn: 'Interdental', consonantClass: 'fricative', ipa: 'θ', latin: 'th' },
  'ج': { id: 'palatal', labelAr: 'وسط اللسان مع الحنك الأعلى', labelEn: 'Palato-alveolar', consonantClass: 'affricate', ipa: 'dʒ', latin: 'j' },
  'ح': { id: 'pharyngeal', labelAr: 'وسط الحلق', labelEn: 'Pharyngeal', isGuttural: true, consonantClass: 'fricative', ipa: 'ħ', latin: 'ḥ' },
  'خ': { id: 'uvular_f', labelAr: 'أدنى الحلق', labelEn: 'Velar / Uvular', isGuttural: true, consonantClass: 'fricative', ipa: 'x', latin: 'kh' },
  'د': { id: 'alveolar', labelAr: 'طرف اللسان وأصول الثنايا', labelEn: 'Denti-alveolar', consonantClass: 'stop', ipa: 'd', latin: 'd' },
  'ذ': { id: 'interdental', labelAr: 'طرف اللسان مع أطراف الثنايا', labelEn: 'Interdental', consonantClass: 'fricative', ipa: 'ð', latin: 'dh' },
  'ر': { id: 'alveolar_trill', labelAr: 'طرف اللسان (مكرّر)', labelEn: 'Alveolar trill', consonantClass: 'liquid', ipa: 'r', latin: 'r' },
  'ز': { id: 'alveolar_s', labelAr: 'طرف اللسان والصفير', labelEn: 'Alveolar sibilant', consonantClass: 'fricative', ipa: 'z', latin: 'z' },
  'س': { id: 'alveolar_s', labelAr: 'طرف اللسان والصفير', labelEn: 'Alveolar sibilant', consonantClass: 'fricative', ipa: 's', latin: 's' },
  'ش': { id: 'palatal_f', labelAr: 'وسط اللسان (تفشٍّ)', labelEn: 'Postalveolar', consonantClass: 'fricative', ipa: 'ʃ', latin: 'sh' },
  'ص': { id: 'emphatic_s', labelAr: 'طرف اللسان (إطباق وتفخيم)', labelEn: 'Emphatic alveolar', isEmphatic: true, consonantClass: 'fricative', ipa: 'sˤ', latin: 'ṣ' },
  'ض': { id: 'emphatic_d', labelAr: 'حافة اللسان مع الأضراس (إطباق)', labelEn: 'Emphatic lateral-alveolar', isEmphatic: true, consonantClass: 'stop', ipa: 'dˤ', latin: 'ḍ' },
  'ط': { id: 'emphatic_t', labelAr: 'طرف اللسان (إطباق وتفخيم)', labelEn: 'Emphatic denti-alveolar', isEmphatic: true, consonantClass: 'stop', ipa: 'tˤ', latin: 'ṭ' },
  'ظ': { id: 'emphatic_dh', labelAr: 'طرف اللسان مع الثنايا (إطباق)', labelEn: 'Emphatic interdental', isEmphatic: true, consonantClass: 'fricative', ipa: 'ðˤ', latin: 'ẓ' },
  'ع': { id: 'pharyngeal_v', labelAr: 'وسط الحلق (مجهور)', labelEn: 'Voiced pharyngeal', isGuttural: true, consonantClass: 'fricative', ipa: 'ʕ', latin: 'ʿ' },
  'غ': { id: 'uvular_v', labelAr: 'أدنى الحلق (مجهور)', labelEn: 'Voiced uvular', isGuttural: true, consonantClass: 'fricative', ipa: 'ʁ', latin: 'gh' },
  'ف': { id: 'labiodental', labelAr: 'بطن الشفة وأطراف الثنايا', labelEn: 'Labiodental', consonantClass: 'fricative', ipa: 'f', latin: 'f' },
  'ق': { id: 'uvular_stop', labelAr: 'أقصى اللسان مع اللهاة', labelEn: 'Uvular stop', isEmphatic: true, isGuttural: true, consonantClass: 'stop', ipa: 'q', latin: 'q' },
  'ك': { id: 'velar', labelAr: 'أقصى اللسان مع الحنك اللحمي', labelEn: 'Velar stop', consonantClass: 'stop', ipa: 'k', latin: 'k' },
  'ل': { id: 'lateral', labelAr: 'أدنى حافة اللسان (انحراف)', labelEn: 'Alveolar lateral', consonantClass: 'liquid', ipa: 'l', latin: 'l' },
  'م': { id: 'bilabial_n', labelAr: 'الشفتان مع الخيشوم', labelEn: 'Bilabial nasal', consonantClass: 'nasal', ipa: 'm', latin: 'm' },
  'ن': { id: 'alveolar_n', labelAr: 'طرف اللسان مع الخيشوم', labelEn: 'Alveolar nasal', consonantClass: 'nasal', ipa: 'n', latin: 'n' },
  'ه': { id: 'glottal_f', labelAr: 'أقصى الحلق (همس)', labelEn: 'Glottal fricative', isGuttural: true, consonantClass: 'fricative', ipa: 'h', latin: 'h' },
  'ة': { id: 'ta_marbuta', labelAr: 'تاء مربوطة (هاء وقفاً)', labelEn: 'Tāʾ marbūṭa (-a/-at)', consonantClass: 'fricative', ipa: 'a', latin: 'a' },
  'و': { id: 'bilabial_g', labelAr: 'الشفتان / الجوف', labelEn: 'Labiovelar / long ū', consonantClass: 'glide', ipa: 'w', latin: 'w' },
  'ي': { id: 'palatal_g', labelAr: 'وسط اللسان / الجوف', labelEn: 'Palatal / long ī', consonantClass: 'glide', ipa: 'j', latin: 'y' },
};

const DEFAULT_MAKHRAJ: MakhrajInfo = {
  id: 'other',
  labelAr: 'حرف عربي',
  labelEn: 'Arabic letter',
  consonantClass: 'other',
  ipa: '',
  latin: '',
};

const VOWELS: Record<VowelInfo['code'], VowelInfo> = {
  fatha: { code: 'fatha', labelAr: 'فتحة', labelEn: 'Fatḥa (short a)', ipa: 'a', latin: 'a', formants: [740, 1220, 2500], isLong: false },
  kasra: { code: 'kasra', labelAr: 'كسرة', labelEn: 'Kasra (short i)', ipa: 'i', latin: 'i', formants: [320, 2260, 2900], isLong: false },
  damma: { code: 'damma', labelAr: 'ضمة', labelEn: 'Ḍamma (short u)', ipa: 'u', latin: 'u', formants: [360, 860, 2300], isLong: false },
  sukun: { code: 'sukun', labelAr: 'سكون', labelEn: 'Sukūn (consonant stop)', ipa: '', latin: '', formants: [500, 1400, 2500], isLong: false },
  fathatan: { code: 'fathatan', labelAr: 'تنوين فتح', labelEn: 'Tanwīn fatḥ (-an)', ipa: 'an', latin: 'an', formants: [720, 1250, 2500], isLong: false },
  kasratan: { code: 'kasratan', labelAr: 'تنوين كسر', labelEn: 'Tanwīn kasr (-in)', ipa: 'in', latin: 'in', formants: [330, 2180, 2850], isLong: false },
  dammatan: { code: 'dammatan', labelAr: 'تنوين ضم', labelEn: 'Tanwīn ḍamm (-un)', ipa: 'un', latin: 'un', formants: [365, 890, 2320], isLong: false },
  long_a: { code: 'long_a', labelAr: 'مدّ بالألف', labelEn: 'Long alif (ā)', ipa: 'aː', latin: 'ā', formants: [760, 1180, 2480], isLong: true },
  long_i: { code: 'long_i', labelAr: 'مدّ بالياء', labelEn: 'Long yāʾ (ī)', ipa: 'iː', latin: 'ī', formants: [290, 2360, 3000], isLong: true },
  long_u: { code: 'long_u', labelAr: 'مدّ بالواو', labelEn: 'Long wāw (ū)', ipa: 'uː', latin: 'ū', formants: [320, 780, 2240], isLong: true },
  none: { code: 'none', labelAr: 'بلا تشكيل', labelEn: 'Unvocalized', ipa: '', latin: '', formants: [520, 1380, 2500], isLong: false },
};

interface RawUnit {
  base: string;
  marks: string[];
  rawText: string;
}

function tokenizeGraphemes(input: string): RawUnit[] {
  const cleaned = input.replaceAll(TATWEEL, '').trim();
  const units: RawUnit[] = [];

  for (const ch of cleaned) {
    if (COMBINING_MARKS.has(ch)) {
      if (units.length > 0) {
        units[units.length - 1].marks.push(ch);
        units[units.length - 1].rawText += ch;
      }
      continue;
    }
    if (/\s/.test(ch)) {
      if (units.length > 0 && units[units.length - 1].base !== ' ') {
        units.push({ base: ' ', marks: [], rawText: ' ' });
      }
      continue;
    }
    units.push({ base: ch, marks: [], rawText: ch });
  }
  return units;
}

function detectVowelFromMarks(marks: string[]): VowelInfo {
  if (marks.includes(HARAKAT_MADDA)) return VOWELS.long_a;
  if (marks.includes(HARAKAT_DAGGER_ALIF)) return VOWELS.long_a;
  if (marks.includes(HARAKAT_FATHATAN)) return VOWELS.fathatan;
  if (marks.includes(HARAKAT_DAMMATAN)) return VOWELS.dammatan;
  if (marks.includes(HARAKAT_KASRATAN)) return VOWELS.kasratan;
  if (marks.includes(HARAKAT_FATHA)) return VOWELS.fatha;
  if (marks.includes(HARAKAT_KASRA)) return VOWELS.kasra;
  if (marks.includes(HARAKAT_DAMMA)) return VOWELS.damma;
  if (marks.includes(HARAKAT_SUKUN)) return VOWELS.sukun;
  return VOWELS.none;
}

const WEIGHT_LABELS: Record<SyllableWeight, { ar: string; en: string }> = {
  short: { ar: 'مقطع قصير', en: 'Short' },
  long: { ar: 'مقطع طويل', en: 'Long' },
  overlong: { ar: 'فائق الطول', en: 'Overlong' },
};

/**
 * Generates a structured phonetic & prosodic recitation plan for any Arabic word or phrase.
 */
export function buildPronunciationPlan(
  text: string,
  style: RecitationStyle = 'classical'
): PronunciationPlan {
  const units = tokenizeGraphemes(text);
  const rawSegments: Array<{
    text: string;
    baseLetter: string;
    hasShadda: boolean;
    vowel: VowelInfo;
    makhraj: MakhrajInfo;
    weight: SyllableWeight;
  }> = [];

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    if (unit.base === ' ') continue;

    const makhraj = ARABIC_MAKHARIJ[unit.base] ?? DEFAULT_MAKHRAJ;
    const hasShadda = unit.marks.includes(HARAKAT_SHADDA);
    let vowel = detectVowelFromMarks(unit.marks);
    let combinedText = unit.rawText;
    let weight: SyllableWeight = 'short';

    if (unit.base === 'آ') {
      vowel = VOWELS.long_a;
      weight = 'long';
    } else if (unit.base === 'ة' && vowel.code === 'none') {
      vowel = VOWELS.fatha;
      weight = 'short';
    }

    const next = units[i + 1];
    const nextIsBare = next && next.base !== ' ' && next.marks.length === 0;
    const nextHasSukun = next && next.marks.includes(HARAKAT_SUKUN);

    // Absorb long vowel mater lectionis (ا / ى / و / ي) into the preceding syllable
    if (
      next &&
      nextIsBare &&
      ((next.base === 'ا' || next.base === 'ى') && (vowel.code === 'fatha' || vowel.code === 'none'))
    ) {
      vowel = VOWELS.long_a;
      combinedText += next.rawText;
      weight = 'long';
      i += 1;
    } else if (next && nextIsBare && next.base === 'ي' && vowel.code === 'kasra') {
      vowel = VOWELS.long_i;
      combinedText += next.rawText;
      weight = 'long';
      i += 1;
    } else if (next && nextIsBare && next.base === 'و' && vowel.code === 'damma') {
      vowel = VOWELS.long_u;
      combinedText += next.rawText;
      weight = 'long';
      i += 1;
    } else if (next && nextHasSukun && next.base !== ' ') {
      // Closed syllable (CVC)
      combinedText += next.rawText;
      weight = 'long';
      i += 1;
    } else if (hasShadda || vowel.code === 'fathatan' || vowel.code === 'kasratan' || vowel.code === 'dammatan') {
      weight = 'long';
    } else if (vowel.code === 'sukun') {
      weight = 'short';
    }

    // Check if an already-long syllable is followed by a final bare consonant (CVVC)
    if (weight === 'long' && vowel.isLong && i === units.length - 2 && units[i + 1]?.base !== ' ') {
      const trailing = units[i + 1];
      if (trailing && (trailing.marks.length === 0 || trailing.marks.includes(HARAKAT_SUKUN))) {
        combinedText += trailing.rawText;
        weight = 'overlong';
        i += 1;
      }
    }

    rawSegments.push({
      text: combinedText,
      baseLetter: unit.base,
      hasShadda,
      vowel,
      makhraj,
      weight,
    });
  }

  // Timing presets in milliseconds (classical favors crisp 2:1 long:short ratio)
  const baseShort = style === 'classical' ? 320 : style === 'syllable' ? 380 : 220;
  const pauseBetween = style === 'syllable' ? 210 : style === 'classical' ? 55 : 30;

  let cursorMs = 0;
  const segments: PhoneticSegment[] = rawSegments.map((seg, idx) => {
    const isLast = idx === rawSegments.length - 1;
    const isPenult = idx === rawSegments.length - 2;
    const weightFactor =
      seg.weight === 'overlong' ? 2.15 : seg.weight === 'long' ? 1.75 : 1.0;
    const shaddaBonus = seg.hasShadda ? 110 : 0;
    const durationMs = Math.round(baseShort * weightFactor + shaddaBonus);

    // Classical Arabic stress falls on the rightmost non-final heavy syllable, else penult/first
    const stress = seg.weight === 'long' && !isLast ? 0.95 : isPenult ? 0.78 : isLast ? 0.55 : 0.62;
    // Gentle rising-falling prosodic pitch curve
    const pos = rawSegments.length > 1 ? idx / (rawSegments.length - 1) : 0.5;
    const pitchMultiplier =
      rawSegments.length === 1
        ? 1.0
        : pos < 0.6
          ? 0.98 + pos * 0.14
          : 1.064 - (pos - 0.6) * 0.36;

    const pauseAfterMs = isLast ? 0 : pauseBetween;
    const consIpa = seg.baseLetter === 'ا' || seg.baseLetter === 'آ' ? seg.makhraj.ipa : seg.makhraj.ipa;
    const geminateIpa = seg.hasShadda && consIpa && !seg.baseLetter.match(/[اآ]/) ? consIpa : '';
    const extraTail = seg.text.length > 1 && seg.weight === 'overlong'
      ? ARABIC_MAKHARIJ[[...seg.text].at(-1) ?? '']?.ipa ?? ''
      : seg.text.length > 1 && !seg.vowel.isLong && seg.text.includes(HARAKAT_SUKUN)
        ? (() => {
            const lastChar = [...seg.text].filter((c) => !COMBINING_MARKS.has(c)).at(-1) ?? '';
            return ARABIC_MAKHARIJ[lastChar]?.ipa ?? '';
          })()
        : '';

    const segIpa =
      seg.baseLetter === 'آ'
        ? `ʔaː${extraTail}`
        : `${geminateIpa}${consIpa}${seg.vowel.ipa}${extraTail}`;

    const geminateLatin = seg.hasShadda && seg.makhraj.latin && !seg.baseLetter.match(/[اآ]/) ? seg.makhraj.latin : '';
    const extraTailLatin = extraTail
      ? (() => {
          const lastChar = [...seg.text].filter((c) => !COMBINING_MARKS.has(c)).at(-1) ?? '';
          return ARABIC_MAKHARIJ[lastChar]?.latin ?? '';
        })()
      : '';

    const segLatin =
      seg.baseLetter === 'آ'
        ? `ʾā${extraTailLatin}`
        : `${geminateLatin}${seg.makhraj.latin}${seg.vowel.latin}${extraTailLatin}`;

    const built: PhoneticSegment = {
      id: `seg-${idx}`,
      index: idx,
      text: seg.text,
      baseLetter: seg.baseLetter,
      hasShadda: seg.hasShadda,
      vowel: seg.vowel,
      makhraj: seg.makhraj,
      weight: seg.weight,
      weightLabelAr: WEIGHT_LABELS[seg.weight].ar,
      weightLabelEn: WEIGHT_LABELS[seg.weight].en,
      ipa: segIpa,
      latin: segLatin,
      durationMs,
      startMs: cursorMs,
      pauseAfterMs,
      stress,
      pitchMultiplier: Number(pitchMultiplier.toFixed(3)),
    };

    cursorMs += durationMs + pauseAfterMs;
    return built;
  });

  const letterCount = [...text.replaceAll(TATWEEL, '')].filter(
    (c) => !COMBINING_MARKS.has(c) && !/\s/.test(c)
  ).length;

  return {
    originalText: text,
    cleanedText: text.replaceAll(TATWEEL, '').trim(),
    style,
    segments,
    totalDurationMs: Math.max(0, cursorMs),
    ipaCombined: `/${segments.map((s) => s.ipa).join('')}/`,
    latinCombined: segments.map((s) => s.latin).join(''),
    letterCount,
    shortCount: segments.filter((s) => s.weight === 'short').length,
    longCount: segments.filter((s) => s.weight === 'long').length,
    overlongCount: segments.filter((s) => s.weight === 'overlong').length,
  };
}
