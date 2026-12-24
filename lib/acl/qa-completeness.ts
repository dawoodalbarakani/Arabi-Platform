import type { CertaintyCode, EntryDetailDTO } from './types';

export type QaTabTarget =
  | 'general'
  | 'morph'
  | 'senses'
  | 'forms'
  | 'etymology'
  | 'relations'
  | 'sources';

export interface QaCheckItem {
  id: string;
  passed: boolean;
  severity: 'required' | 'recommended';
  weight: number;
  tabTarget: QaTabTarget;
  labelAr: string;
  labelEn: string;
  hintAr: string;
  hintEn: string;
}

export interface EntryCompletenessReport {
  score: number;
  passedWeight: number;
  totalWeight: number;
  requiredPassed: number;
  requiredTotal: number;
  readyForReview: boolean;
  readyForPublication: boolean;
  tier: 'incomplete' | 'review_ready' | 'publication_grade';
  checks: QaCheckItem[];
}

export interface QaInspectableInput {
  lemmaText: string;
  transliteration?: string | null;
  partOfSpeech: string[];
  rootText?: string | null;
  rootCertainty?: CertaintyCode | null;
  patternText?: string | null;
  pronunciationCount: number;
  formCount: number;
  senses: Array<{
    definitionAr: string;
    definitionEn?: string | null;
    usageNote?: string | null;
    exampleCount: number;
    attestationCount: number;
    domainCount: number;
  }>;
  etymology?: {
    classification?: string | null;
    certaintyCode?: CertaintyCode | null;
    explanation?: string | null;
  } | null;
  sourceCount: number;
  relationCount: number;
}

export function entryDtoToQaInput(entry: EntryDetailDTO): QaInspectableInput {
  return {
    lemmaText: entry.lemma.textOriginal,
    transliteration: entry.lemma.transliteration,
    partOfSpeech: entry.partOfSpeech,
    rootText: entry.roots[0]?.rootText ?? null,
    rootCertainty: entry.roots[0]?.certaintyCode ?? null,
    patternText: entry.morphology.find((m) => m.patternText)?.patternText ?? null,
    pronunciationCount: entry.pronunciations.length,
    formCount: entry.forms.length,
    senses: entry.senses.map((s) => ({
      definitionAr: s.definitions.find((d) => d.languageCode === 'ar')?.definitionText ?? '',
      definitionEn: s.definitions.find((d) => d.languageCode === 'en')?.definitionText ?? null,
      usageNote: s.definitions.find((d) => d.languageCode === 'ar')?.usageNote ?? null,
      exampleCount: s.examples.length,
      attestationCount: s.attestations.length,
      domainCount: s.tags.filter((t) => t.vocabulary === 'domain').length,
    })),
    etymology: entry.etymologies[0]
      ? {
          classification: entry.etymologies[0].classification,
          certaintyCode: entry.etymologies[0].certaintyCode,
          explanation: entry.etymologies[0].explanation,
        }
      : null,
    sourceCount: entry.sources.length,
    relationCount: entry.relations.length,
  };
}

export function evaluateEntryCompleteness(input: QaInspectableInput): EntryCompletenessReport {
  const hasArabicDiacritic = /[\u064B-\u065F\u0670]/.test(input.lemmaText);
  const validSenses = input.senses.filter((s) => s.definitionAr.trim().length > 0);
  const hasBilingualGloss = validSenses.some((s) => Boolean(s.definitionEn?.trim()));
  const hasExamplesOrAttestations = validSenses.some(
    (s) => s.exampleCount > 0 || s.attestationCount > 0
  );
  const hasAttestedQuotation = validSenses.some((s) => s.attestationCount > 0);
  const hasDomains = validSenses.some((s) => s.domainCount > 0);
  const hasMorphology =
    Boolean(input.patternText?.trim()) ||
    Boolean(input.rootText?.trim() && input.rootCertainty);
  const hasEtymology =
    Boolean(input.etymology?.certaintyCode) &&
    Boolean(input.etymology?.explanation?.trim());

  const checks: QaCheckItem[] = [
    {
      id: 'headword_vocalized',
      passed: input.lemmaText.trim().length > 0 && (hasArabicDiacritic || Boolean(input.transliteration?.trim())),
      severity: 'required',
      weight: 12,
      tabTarget: 'general',
      labelAr: 'تشكيل اللفظ الأصلي والنقل الحرفي',
      labelEn: 'Vocalized headword & transliteration',
      hintAr: 'اضبط اللفظ المعجمي بالشكل الكامل وأضف النقل الحرفي في تبويب الأساسية.',
      hintEn: 'Preserve full diacritics on the headword and add transliteration in Core.',
    },
    {
      id: 'sense_ar_definition',
      passed: validSenses.length > 0,
      severity: 'required',
      weight: 18,
      tabTarget: 'senses',
      labelAr: 'تعريف عربي علمي محرر',
      labelEn: 'Core Arabic definition(s)',
      hintAr: 'يشترط معيار ACL وجود معنى واحد بتعريف عربي غير دائري على الأقل.',
      hintEn: 'ACL requires at least one sense with a clear Arabic definition.',
    },
    {
      id: 'morphology_root_pattern',
      passed: hasMorphology,
      severity: 'required',
      weight: 12,
      tabTarget: 'morph',
      labelAr: 'التحليل الصرفي (الجذر والوزن)',
      labelEn: 'Morphological analysis (root & pattern)',
      hintAr: 'حدد الجذر بدرجة يقين E1–E5 والوزن الصرفي أو وثّق غيابه للدخيل.',
      hintEn: 'Specify root with E1–E5 certainty and morphological pattern.',
    },
    {
      id: 'etymology_certainty',
      passed: hasEtymology,
      severity: 'required',
      weight: 12,
      tabTarget: 'etymology',
      labelAr: 'التأصيل التاريخي ودرجة اليقين (E1–E5)',
      labelEn: 'Etymology & E1–E5 certainty scale',
      hintAr: 'اختر التصنيف التأصيلي ودرجة اليقين مع شرح تاريخي موجز.',
      hintEn: 'Provide etymology classification, certainty code, and historical note.',
    },
    {
      id: 'reference_sources',
      passed: input.sourceCount > 0,
      severity: 'required',
      weight: 12,
      tabTarget: 'sources',
      labelAr: 'مصدر مرجعي واحد على الأقل',
      labelEn: 'At least one reference source',
      hintAr: 'اربط المدخل بمصدر معجمي أو مدوني معتمد لتوثيق البيانات.',
      hintEn: 'Link at least one authoritative source in the Sources tab.',
    },
    {
      id: 'attested_citations',
      passed: hasAttestedQuotation,
      severity: 'recommended',
      weight: 10,
      tabTarget: 'senses',
      labelAr: 'شواهد موثقة بمصدر وتاريخ',
      labelEn: 'Attested corpus citations',
      hintAr: 'أضف شاهداً نصياً موثقاً بمصدر وتاريخ وموضع الإحالة لكل معنى.',
      hintEn: 'Attach at least one dated attestation linked to a reference source.',
    },
    {
      id: 'bilingual_and_usage',
      passed: hasBilingualGloss && (hasExamplesOrAttestations || hasDomains),
      severity: 'recommended',
      weight: 8,
      tabTarget: 'senses',
      labelAr: 'التعريف الإنجليزي والمجالات الدلالية',
      labelEn: 'Bilingual gloss & domain tags',
      hintAr: 'أكمل المكافئ الإنجليزي والمجالات المعرفية لتعزيز البحث المقارن.',
      hintEn: 'Add English scholarly glosses and domain taxonomy codes.',
    },
    {
      id: 'pronunciation_ipa',
      passed: input.pronunciationCount > 0,
      severity: 'recommended',
      weight: 6,
      tabTarget: 'morph',
      labelAr: 'التمثيل الصوتي (IPA)',
      labelEn: 'Phonetic IPA transcription',
      hintAr: 'سجّل النطق بالأبجدية الصوتية الدولية وتنوعه اللهجي أو الفصيح.',
      hintEn: 'Record IPA transcription and language variety in Morphology.',
    },
    {
      id: 'inflected_forms',
      passed: input.formCount > 0,
      severity: 'recommended',
      weight: 5,
      tabTarget: 'forms',
      labelAr: 'الصيغ الصرفية واللهجية',
      labelEn: 'Inflected & derived forms',
      hintAr: 'أضف صيغ الجمع أو التصريف أو المشتقات الشائعة للفظ.',
      hintEn: 'Add plurals, inflected forms, or derived variants in Forms.',
    },
    {
      id: 'semantic_relations',
      passed: input.relationCount > 0,
      severity: 'recommended',
      weight: 5,
      tabTarget: 'relations',
      labelAr: 'العلاقات الدلالية والمعجمية',
      labelEn: 'Semantic & lexical relations',
      hintAr: 'اربط المدخل بمرادفاته أو أضداده أو مشتقاته في شبكة المعجم.',
      hintEn: 'Link synonyms, antonyms, hypernyms, or derivatives in Relations.',
    },
  ];

  const totalWeight = checks.reduce((acc, c) => acc + c.weight, 0);
  const passedWeight = checks.reduce((acc, c) => (c.passed ? acc + c.weight : acc), 0);
  const score = totalWeight > 0 ? Math.round((passedWeight / totalWeight) * 100) : 0;

  const requiredChecks = checks.filter((c) => c.severity === 'required');
  const requiredPassed = requiredChecks.filter((c) => c.passed).length;
  const requiredTotal = requiredChecks.length;
  const readyForReview = requiredPassed === requiredTotal;
  const readyForPublication = readyForReview && score >= 80;

  const tier: EntryCompletenessReport['tier'] = !readyForReview
    ? 'incomplete'
    : readyForPublication
      ? 'publication_grade'
      : 'review_ready';

  return {
    score,
    passedWeight,
    totalWeight,
    requiredPassed,
    requiredTotal,
    readyForReview,
    readyForPublication,
    tier,
    checks,
  };
}
