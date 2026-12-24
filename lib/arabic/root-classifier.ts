/**
 * Arabic Morphological Root Classifier
 * Pure TypeScript helper for accurately classifying Arabic roots into classical
 * ṣarf (صرف) categories: Sound, Hamzated, Geminate, Assimilated, Hollow,
 * Defective, Doubly Weak (Lafīf), and Quadrilateral.
 */

export type MorphClass =
  | 'sound'
  | 'hamzated'
  | 'geminate'
  | 'assimilated'
  | 'hollow'
  | 'defective'
  | 'doubly_weak_sep'
  | 'doubly_weak_adj'
  | 'quadriliteral'
  | 'extended';

export interface MorphClassMeta {
  code: MorphClass;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  descriptionEn: string;
}

export const MORPH_CLASS_META: Record<MorphClass, MorphClassMeta> = {
  sound: {
    code: 'sound',
    labelAr: 'صحيح سالم',
    labelEn: 'Sound',
    descriptionAr: 'ثلاثي خالٍ من أحرف العلة والهمزة والتضعيف.',
    descriptionEn: 'Triliteral with three distinct strong consonants (no hamza, doubling, or weak radicals).',
  },
  hamzated: {
    code: 'hamzated',
    labelAr: 'صحيح مهموز',
    labelEn: 'Hamzated',
    descriptionAr: 'أحد أصوله همزة (أولاً أو وسطاً أو آخراً).',
    descriptionEn: 'Contains a glottal stop (hamza) as one of its radicals.',
  },
  geminate: {
    code: 'geminate',
    labelAr: 'صحيح مضعّف',
    labelEn: 'Geminate',
    descriptionAr: 'عينه ولامه من جنس واحد نحو (م د د) و(ح ب ب).',
    descriptionEn: 'Second and third radicals are identical (e.g., m-d-d, ḥ-b-b).',
  },
  assimilated: {
    code: 'assimilated',
    labelAr: 'معتل مثال',
    labelEn: 'Assimilated',
    descriptionAr: 'فاؤه حرف علة (و/ي) نحو (و ع د) و(ي س ر).',
    descriptionEn: 'Initial radical is weak (w or y), e.g., w-ʿ-d, y-s-r.',
  },
  hollow: {
    code: 'hollow',
    labelAr: 'معتل أجوف',
    labelEn: 'Hollow',
    descriptionAr: 'عينه حرف علة (و/ي) نحو (ق و ل) و(ب ي ع).',
    descriptionEn: 'Medial radical is weak (w or y), e.g., q-w-l, b-y-ʿ.',
  },
  defective: {
    code: 'defective',
    labelAr: 'معتل ناقص',
    labelEn: 'Defective',
    descriptionAr: 'لامه حرف علة (و/ي) نحو (د ع و) و(ر م ي).',
    descriptionEn: 'Final radical is weak (w or y), e.g., d-ʿ-w, r-m-y.',
  },
  doubly_weak_sep: {
    code: 'doubly_weak_sep',
    labelAr: 'لفيف مفروق',
    labelEn: 'Doubly Weak (Sep.)',
    descriptionAr: 'فاؤه ولامه حرفا علة يفصل بينهما حرف صحيح نحو (و ق ي).',
    descriptionEn: 'First and third radicals are weak, separated by a strong consonant.',
  },
  doubly_weak_adj: {
    code: 'doubly_weak_adj',
    labelAr: 'لفيف مقرون',
    labelEn: 'Doubly Weak (Adj.)',
    descriptionAr: 'عينه ولامه حرفا علة متجاوران نحو (ط و ي) و(ح ي ي).',
    descriptionEn: 'Second and third radicals are adjacent weak consonants.',
  },
  quadriliteral: {
    code: 'quadriliteral',
    labelAr: 'رباعي مجرد',
    labelEn: 'Quadriliteral',
    descriptionAr: 'جذر أصلي مكوّن من أربعة أحرف أصول نحو (ت ر ج م) و(د ح ر ج).',
    descriptionEn: 'Four-radical consonantal root (e.g., t-r-j-m, d-ḥ-r-j).',
  },
  extended: {
    code: 'extended',
    labelAr: 'موسّع / خماسي',
    labelEn: 'Extended',
    descriptionAr: 'جذر خماسي أو صيغة غير قياسية.',
    descriptionEn: 'Five-radical or extended non-canonical root.',
  },
};

const WEAK = new Set(['و', 'ي', 'ا', 'ى']);
const HAMZA = new Set(['ء', 'أ', 'إ', 'آ', 'ؤ', 'ئ']);

export function canonicalFirstLetter(letter: string): string {
  if (HAMZA.has(letter) || letter === 'ا' || letter === 'ى') return 'أ';
  return letter;
}

export function classifyArabicRoot(rootText: string): {
  radicals: string[];
  rootType: 'consonantal' | 'quadriliteral' | 'extended';
  morphClass: MorphClass;
  firstLetter: string;
} {
  const radicals = rootText
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const firstLetter = canonicalFirstLetter(radicals[0] ?? 'أ');

  if (radicals.length === 4) {
    return {
      radicals,
      rootType: 'quadriliteral',
      morphClass: 'quadriliteral',
      firstLetter,
    };
  }
  if (radicals.length >= 5) {
    return {
      radicals,
      rootType: 'extended',
      morphClass: 'extended',
      firstLetter,
    };
  }

  const [r1 = '', r2 = '', r3 = ''] = radicals;
  const w1 = WEAK.has(r1);
  const w2 = WEAK.has(r2);
  const w3 = WEAK.has(r3);
  const hasHamza = HAMZA.has(r1) || HAMZA.has(r2) || HAMZA.has(r3);

  let morphClass: MorphClass = 'sound';
  if (w1 && w3) {
    morphClass = 'doubly_weak_sep';
  } else if (w2 && w3) {
    morphClass = 'doubly_weak_adj';
  } else if (w1) {
    morphClass = 'assimilated';
  } else if (w2) {
    morphClass = 'hollow';
  } else if (w3) {
    morphClass = 'defective';
  } else if (r2 && r2 === r3) {
    morphClass = 'geminate';
  } else if (hasHamza) {
    morphClass = 'hamzated';
  }

  return {
    radicals,
    rootType: 'consonantal',
    morphClass,
    firstLetter,
  };
}
