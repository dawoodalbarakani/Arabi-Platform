/**
 * Chronological Etymological Timeline Builder
 * Builds structured Proto-Semitic → Old Arabic → Classical Arabic →
 * Medieval Lexicography → Modern Arabic semantic-shift timelines.
 *
 * Scientific honesty rule: Reconstructed stages are explicitly marked as
 * `reconstructed` or `disputed` (E4) and NEVER disguised as verified attestations.
 */

import type { CertaintyCode, EntryDetailDTO } from './types';

export type StageEvidenceStatus = 'reconstructed' | 'attested' | 'lexicographical' | 'contemporary' | 'disputed';

export interface TimelineStage {
  id: string;
  eraId: string;
  eraLabelAr: string;
  eraLabelEn: string;
  periodSpan: string;
  form: string;
  languageLabelAr: string;
  languageLabelEn: string;
  shiftTitleAr: string;
  shiftTitleEn: string;
  shiftSummaryAr: string;
  shiftSummaryEn: string;
  status: StageEvidenceStatus;
  certainty: CertaintyCode;
  sourceNoteAr: string;
  sourceNoteEn: string;
}

export interface EtymologicalTimelineData {
  entryPublicId: string;
  lemmaText: string;
  isCuratedSpecimen: boolean;
  stages: TimelineStage[];
}

const CURATED_TIMELINES: Record<string, TimelineStage[]> = {
  'ACL-LEX-000001': [
    {
      id: 'proto-semitic',
      eraId: 'proto',
      eraLabelAr: 'الجذر السامي المقارَن',
      eraLabelEn: 'Comparative Semitic',
      periodSpan: 'c. 3000–1200 BCE',
      form: '*k-t-b (reconstructed)',
      languageLabelAr: 'السامية الوسطى / الشمالية الغربية',
      languageLabelEn: 'Central / Northwest Semitic',
      shiftTitleAr: 'معنى الجمع والضمّ والخطّ',
      shiftTitleEn: 'Gathering, joining & inscribing',
      shiftSummaryAr:
        'تشير المقارنات السامية (الآرامية والعبرية والجعزية) إلى نواة دلالية تجمع بين ضمّ الأشياء بعضها إلى بعض وتدوين العلامات على وسيط صلب أو رقيق.',
      shiftSummaryEn:
        'Comparative Semitic cognates (Aramaic k-t-b, Hebrew kāṯaḇ, Geʿez k-t-b) point to a semantic core around gathering/binding elements and inscribing marks.',
      status: 'reconstructed',
      certainty: 'E2',
      sourceNoteAr: 'إعادة بناء لغوي مقارَن — غير موثّق بنص عربي مباشر من هذه الحقبة.',
      sourceNoteEn: 'Comparative reconstruction; not directly attested in an Arabic text of this era.',
    },
    {
      id: 'old-arabic',
      eraId: 'old',
      eraLabelAr: 'العربية القديمة والنقوش',
      eraLabelEn: 'Old Arabic & Epigraphy',
      periodSpan: 'c. 500 BCE – 500 CE',
      form: 'ktb / كتاب',
      languageLabelAr: 'نقوش عربية قديمة وشمالية',
      languageLabelEn: 'Ancient North Arabian / Old Arabic',
      shiftTitleAr: 'التوثيق بالكتابة والعهد',
      shiftTitleEn: 'Written record & covenant',
      shiftSummaryAr:
        'استقر الجذر (ك ت ب) في مجال النقوش والتراسل والعقود، مشيراً إلى ما يُخطّ ويُحفظ لإثبات الخبر أو الالتزام.',
      shiftSummaryEn:
        'The root stabilized in epigraphic, administrative, and contractual contexts denoting inscribed records and written obligations.',
      status: 'attested',
      certainty: 'E1',
      sourceNoteAr: 'شواهد مقارَنة مع صيغ الفعل والاسم في النقوش السامية الجنوبية والشمالية.',
      sourceNoteEn: 'Supported by epigraphic cognates in North and South Arabian inscriptions.',
    },
    {
      id: 'classical',
      eraId: 'classical',
      eraLabelAr: 'العربية الفصحى التراثية',
      eraLabelEn: 'Classical Arabic',
      periodSpan: '6th – 10th c. CE',
      form: 'كِتَاب (ج. كُتُب)',
      languageLabelAr: 'الفصحى الكلاسيكية',
      languageLabelEn: 'Classical Arabic',
      shiftTitleAr: 'الرسالة والعهد والصحيفة الجامعة',
      shiftTitleEn: 'Missive, decree & bound text',
      shiftSummaryAr:
        'اتّسعت الدلالة لتشمل الرسالة الموجهة، والوثيقة الرسمية، والفريضة المكتوبة، والمصحف أو الديوان المجموع بين دفتين.',
      shiftSummaryEn:
        'Semantic scope broadened to encompass official missives, decrees, written ordinances, and collected codices bound between covers.',
      status: 'attested',
      certainty: 'E1',
      sourceNoteAr: 'نصوص فصحى موثّقة وتراسل إداري في العصر الكلاسيكي.',
      sourceNoteEn: 'Widely attested in classical literary prose and chancery correspondence.',
    },
    {
      id: 'medieval',
      eraId: 'medieval',
      eraLabelAr: 'المعاجم الوسيطة والتصنيف',
      eraLabelEn: 'Medieval Lexicography',
      periodSpan: '8th – 15th c. CE',
      form: 'الْكِتَابُ / الْكُتُبُ',
      languageLabelAr: 'تراث المعاجم والتأليف',
      languageLabelEn: 'Classical Lexica (al-ʿAyn, Lisān)',
      shiftTitleAr: 'التقعيد الاصطلاحي للكتاب المؤلَّف',
      shiftTitleEn: 'Codified scholarly book',
      shiftSummaryAr:
        'سجّل الخليل وابن منظور ثبات العلاقة الاشتقاقية بين «كَتَبَ» و«كِتَاب» بمعنى الجمع، واستقرّ المصطلح علَماً على المؤلَّف العلمي المبوَّب.',
      shiftSummaryEn:
        'Lexicographers such as al-Khalīl and Ibn Manẓūr codified the derivational link to gathering (jamʿ) and the scholarly authored treatise.',
      status: 'lexicographical',
      certainty: 'E1',
      sourceNoteAr: 'تأصيل معجمي موثق في أمهات المعاجم التراثية.',
      sourceNoteEn: 'Explicitly documented in foundational medieval Arabic dictionaries.',
    },
    {
      id: 'modern',
      eraId: 'modern',
      eraLabelAr: 'العربية المعاصرة',
      eraLabelEn: 'Modern Arabic',
      periodSpan: '19th c. – Present',
      form: 'كِتَاب / كِتاب إلكتروني',
      languageLabelAr: 'الفصحى المعاصرة والرقمية',
      languageLabelEn: 'Modern Standard & Digital Arabic',
      shiftTitleAr: 'المطبوع والوسائط الرقمية',
      shiftTitleEn: 'Printed volume & e-book',
      shiftSummaryAr:
        'احتفظ اللفظ بدلالته الأساسية مع توسّع حديث نحو الكتب المطبوعة والأعمال الرقمية (الكتاب الإلكتروني والصوتي) وسلاسل النشر العلمي.',
      shiftSummaryEn:
        'Core meaning persists while extending to mass-printed volumes, academic monographs, and digital/audio publications (al-kitāb al-iliktrūnī).',
      status: 'contemporary',
      certainty: 'E1',
      sourceNoteAr: 'استعمال معياري معاصر في النشر والتعليم والمنصات الرقمية.',
      sourceNoteEn: 'Standard contemporary usage across publishing, education, and digital media.',
    },
  ],
  'ACL-LEX-000012': [
    {
      id: 'proto-semitic',
      eraId: 'proto',
      eraLabelAr: 'الأصل المقترح (مختلف فيه)',
      eraLabelEn: 'Proposed Origin (Disputed)',
      periodSpan: 'Before 14th c. CE',
      form: '*q-h-w vs. Kaffa',
      languageLabelAr: 'فرضيات متقابلة (E4)',
      languageLabelEn: 'Competing Hypotheses (E4)',
      shiftTitleAr: 'تعارض المسار العربي والإفريقي',
      shiftTitleEn: 'Internal Arabic vs. Ethiopian toponym',
      shiftSummaryAr:
        'توجد فرضيتان رئيسيتان متعارضتان: عربية تراثية تربطها بالفعل «قَهِيَ» (كفَّ عن الطعام)، وجغرافية تاريخية تنسبها إلى إقليم «كافا» في شرق إفريقيا.',
      shiftSummaryEn:
        'Two main competing etymologies persist: an internal Arabic link to qahiya (to suppress appetite) vs. a geographic borrowing from the Kaffa region of Ethiopia.',
      status: 'disputed',
      certainty: 'E4',
      sourceNoteAr: 'تصنيف E4: لا يُرجَّح أحد القولين دون نص تأصيلي حاسم.',
      sourceNoteEn: 'Classified E4 (Disputed): neither hypothesis is finalized without decisive attestation.',
    },
    {
      id: 'classical',
      eraId: 'classical',
      eraLabelAr: 'العربية الكلاسيكية المبكرة',
      eraLabelEn: 'Early Classical Arabic',
      periodSpan: '8th – 13th c. CE',
      form: 'قَهْوَة',
      languageLabelAr: 'المعاجم والشعر التراثي',
      languageLabelEn: 'Classical Prose & Poetry',
      shiftTitleAr: 'استعمال اللفظ لمشروب مُذهِب للشهوة',
      shiftTitleEn: 'Early beverage sense',
      shiftSummaryAr:
        'وثّقت المعاجم الكلاسيكية لفظ «قَهْوَة» بمعنى مشروب قديم يُزعم أنه يُقْهي صاحبه عن الطعام، قبل شيوع مشروب البنّ في اليمن.',
      shiftSummaryEn:
        'Classical lexica record qahwa for an earlier beverage said to curb appetite, predating the widespread adoption of roasted coffee beans.',
      status: 'attested',
      certainty: 'E2',
      sourceNoteAr: 'شاهد معجمي واضح على اللفظ قبل التحول الدلالي اليمني.',
      sourceNoteEn: 'Clear lexicographical record predating the Yemeni coffee semantic shift.',
    },
    {
      id: 'medieval',
      eraId: 'medieval',
      eraLabelAr: 'انتقال الدلالة في اليمن والحجاز',
      eraLabelEn: 'Yemeni & Ottoman Shift',
      periodSpan: '15th – 17th c. CE',
      form: 'قَهْوَة البُنّ',
      languageLabelAr: 'عربية العصر الوسيط المتأخر',
      languageLabelEn: 'Late Medieval Arabic',
      shiftTitleAr: 'تخصيص اللفظ بمشروب البنّ المحمَّص',
      shiftTitleEn: 'Shift to roasted coffee brew',
      shiftSummaryAr:
        'مع انتشار تحضير البنّ في اليمن والجزيرة ومصر والشام، انتقل لفظ «قَهْوَة» ليدلّ حصراً على المشروب المستخلص من حبوب البن المحمصة.',
      shiftSummaryEn:
        'With the rise of coffeehouse culture in Yemen, Egypt, and the Levant, qahwa shifted definitively to the brew made from roasted coffee beans.',
      status: 'lexicographical',
      certainty: 'E1',
      sourceNoteAr: 'تحول دلالي موثّق وانتشر منه اللفظ إلى اللغات الأوروبية (kahve → coffee).',
      sourceNoteEn: 'Documented shift radiating via Ottoman Turkish kahve into European languages.',
    },
    {
      id: 'modern',
      eraId: 'modern',
      eraLabelAr: 'العربية المعاصرة واللهجات',
      eraLabelEn: 'Modern Standard & Dialects',
      periodSpan: '19th c. – Present',
      form: 'قَهْوَة / مَقْهَى',
      languageLabelAr: 'الفصحى واللهجات الإقليمية',
      languageLabelEn: 'MSA & Regional Dialects',
      shiftTitleAr: 'المشروب والمكان والطقس الاجتماعي',
      shiftTitleEn: 'Beverage, café & social ritual',
      shiftSummaryAr:
        'يُستخدم اللفظ للمشروب وللمكان (في بعض اللهجات: المقهى)، مع تنوع طرق الإعداد (القهوة العربية، التركية، المختصة).',
      shiftSummaryEn:
        'Denotes the beverage, social gathering ritual, and colloquially the café itself across modern varieties.',
      status: 'contemporary',
      certainty: 'E1',
      sourceNoteAr: 'لفظ معياري مشترك في جميع الأقطار العربية المعاصرة.',
      sourceNoteEn: 'Shared pan-Arabic vocabulary across contemporary registers.',
    },
  ],
  'ACL-LEX-000003': [
    {
      id: 'proto-semitic',
      eraId: 'proto',
      eraLabelAr: 'السامية الأم (مقارَن)',
      eraLabelEn: 'Proto-Semitic',
      periodSpan: 'c. 3500–2000 BCE',
      form: '*ʿayn-',
      languageLabelAr: 'معجم الجسد والماء السامي',
      languageLabelEn: 'Proto-Semitic Core Vocabulary',
      shiftTitleAr: 'ازدواج عضوي/طبيعي (العين والينبوع)',
      shiftTitleEn: 'Eye & water-spring polysemy',
      shiftSummaryAr:
        'أحد أقدم الألفاظ السامية المشتركة (الأكادية، العبرية، الآرامية، الأوغاريتية) دلالتُه المزدوجة على عضو الإبصار وينبوع الماء.',
      shiftSummaryEn:
        'One of the oldest shared Semitic nouns (Akkadian īnu, Hebrew ʿayin, Aramaic ʿēnā) carrying both "eye" and "spring" senses.',
      status: 'reconstructed',
      certainty: 'E1',
      sourceNoteAr: 'إعادة بناء عالية اليقين بفضل توافق اللغات السامية كلها.',
      sourceNoteEn: 'High-confidence reconstruction across East, Central, and South Semitic.',
    },
    {
      id: 'classical',
      eraId: 'classical',
      eraLabelAr: 'العربية الفصحى التراثية',
      eraLabelEn: 'Classical Arabic',
      periodSpan: '6th – 10th c. CE',
      form: 'عَيْن (ج. أَعْيُن / عُيُون)',
      languageLabelAr: 'الفصحى الكلاسيكية',
      languageLabelEn: 'Classical Arabic',
      shiftTitleAr: 'التوسّع الاستعاري والمشترك اللفظي',
      shiftTitleEn: 'Rich metaphorical expansion',
      shiftSummaryAr:
        'بلغت «عَيْن» درجة عالية من التعدد الدلالي: حاسة البصر، نبع الماء، الجاسوس، ذات الشيء ونفسه، وخيار الناس (أعيان).',
      shiftSummaryEn:
        'Expanded into broad classical polysemy: organ of sight, spring, scout/spy, essence of a thing, and notables (aʿyān).',
      status: 'attested',
      certainty: 'E1',
      sourceNoteAr: 'من أبرز شواهد المشترك اللفظي في التراث العربي.',
      sourceNoteEn: 'A canonical example of Arabic polysemy (al-mushtarak al-lafẓī).',
    },
    {
      id: 'modern',
      eraId: 'modern',
      eraLabelAr: 'العربية المعاصرة',
      eraLabelEn: 'Modern Arabic',
      periodSpan: '19th c. – Present',
      form: 'عَيْن / عَيِّنَة',
      languageLabelAr: 'الفصحى المعاصرة والعلوم',
      languageLabelEn: 'MSA & Scientific Arabic',
      shiftTitleAr: 'ثبات النواة مع اصطلاحات حديثة',
      shiftTitleEn: 'Stable core + scientific derivatives',
      shiftSummaryAr:
        'استمرّت المعاني المركزية مع بروز اشتقاقات اصطلاحية حديثة مثل «عَيِّنَة» (sample) في الإحصاء والعلوم المخبرية.',
      shiftSummaryEn:
        'Core senses remain vital alongside modern technical derivatives such as ʿayyina (laboratory/statistical sample).',
      status: 'contemporary',
      certainty: 'E1',
      sourceNoteAr: 'استعمال عام وعلمي موثّق.',
      sourceNoteEn: 'Standard everyday and scientific usage.',
    },
  ],
};

export function buildEtymologicalTimeline(entry: EntryDetailDTO): EtymologicalTimelineData {
  const curated = CURATED_TIMELINES[entry.publicId];
  if (curated) {
    return {
      entryPublicId: entry.publicId,
      lemmaText: entry.lemma.textOriginal,
      isCuratedSpecimen: true,
      stages: curated,
    };
  }

  // Honest fallback derived strictly from actual record data (no fabricated attestations)
  const root = entry.roots[0]?.rootText ?? null;
  const etym = entry.etymologies[0];
  const certainty: CertaintyCode = etym?.certaintyCode ?? entry.roots[0]?.certaintyCode ?? 'E3';
  const arDef = entry.senses[0]?.definitions.find((d) => d.languageCode === 'ar')?.definitionText;
  const enDef = entry.senses[0]?.definitions.find((d) => d.languageCode === 'en')?.definitionText;

  const stages: TimelineStage[] = [
    {
      id: 'root-stage',
      eraId: 'proto',
      eraLabelAr: root ? 'الأصل الجذري المسجّل' : 'الأصل التاريخي / المقارَن',
      eraLabelEn: root ? 'Registered Root Origin' : 'Comparative / Non-Root Origin',
      periodSpan: 'Pre-Classical / Historical',
      form: root ?? entry.lemma.textOriginal,
      languageLabelAr: etym?.sourceLanguage ?? (root ? 'جذر عربي صرفي' : 'قيد التوثيق'),
      languageLabelEn: etym?.sourceLanguage ?? (root ? 'Arabic Consonantal Root' : 'Under Documentation'),
      shiftTitleAr: root ? `انتساب إلى الجذر (${root})` : 'تأصيل غير جذري أو قيد المراجعة',
      shiftTitleEn: root ? `Linked to root (${root})` : 'Non-triliteral or pending analysis',
      shiftSummaryAr:
        etym?.explanation ??
        (root
          ? 'يُدرج هذا المدخل ضمن السجل التحريري لجذره الصرفي. لا تتوفر بعد إعادة بناء سامية موثّقة في قاعدة البيانات لهذا المدخل.'
          : 'لا يُجبر هذا المدخل على جذر عربي ثلاثي، وتبقى مرحلة الأصل المقارَن بانتظار التحكيم العلمي.'),
      shiftSummaryEn:
        etym?.explanation ??
        (root
          ? 'Linked to its morphological root in ACL. A curated Proto-Semitic reconstruction has not yet been peer-reviewed for this record.'
          : 'Not forced onto an artificial Arabic triliteral root; comparative origin remains pending editorial review.'),
      status: certainty === 'E4' ? 'disputed' : root ? 'reconstructed' : 'disputed',
      certainty,
      sourceNoteAr: 'ملخص مستنبط آلياً من بيانات السجل — يُراجع قبل النشر الأكاديمي.',
      sourceNoteEn: 'Summary derived from stored record metadata; verify against primary sources.',
    },
    {
      id: 'classical-stage',
      eraId: 'classical',
      eraLabelAr: 'العربية الفصحى والوسيطة',
      eraLabelEn: 'Classical & Medieval Record',
      periodSpan: 'Historical Record',
      form: entry.lemma.textOriginal,
      languageLabelAr: 'التوثيق المعجمي',
      languageLabelEn: 'Lexicographic Record',
      shiftTitleAr: 'تثبيت الصيغة الأصلية',
      shiftTitleEn: 'Original lemma preservation',
      shiftSummaryAr:
        entry.sources[0]
          ? `مرتبط بالمصدر المسجّل: ${entry.sources[0].title}.`
          : 'يحتفظ المعجم برسم اللفظ وتشكيله الأصلي كما ورد في السجل التحريري، مع انتظار ربط شواهد تاريخية مؤرَّخة.',
      shiftSummaryEn:
        entry.sources[0]
          ? `Linked to cataloged source: ${entry.sources[0].title}.`
          : 'ACL preserves the original vocalized lemma pending attachment of dated historical attestations.',
      status: entry.sources.length > 0 ? 'lexicographical' : 'reconstructed',
      certainty,
      sourceNoteAr: entry.sources[0]?.publicId ?? 'قيد استكمال الشواهد التاريخية',
      sourceNoteEn: entry.sources[0]?.publicId ?? 'Historical attestations pending',
    },
    {
      id: 'modern-stage',
      eraId: 'modern',
      eraLabelAr: 'الدلالة الحالية في المعجم',
      eraLabelEn: 'Current Lexicon Definition',
      periodSpan: 'Modern / Active Record',
      form: entry.lemma.textOriginal,
      languageLabelAr: 'السجل النشط في ACL',
      languageLabelEn: 'Active ACL Entry',
      shiftTitleAr: 'المعنى المعتمد حالياً',
      shiftTitleEn: 'Primary registered sense',
      shiftSummaryAr: arDef ?? 'لم يُسجّل تعريف عربي أولي بعد.',
      shiftSummaryEn: enDef ?? 'No primary English gloss recorded yet.',
      status: 'contemporary',
      certainty: entry.editorialStatus === 'published' ? 'E1' : certainty,
      sourceNoteAr: `معرّف السجل: ${entry.publicId} · الإصدار ${entry.versionNo}`,
      sourceNoteEn: `Record ID: ${entry.publicId} · Version ${entry.versionNo}`,
    },
  ];

  return {
    entryPublicId: entry.publicId,
    lemmaText: entry.lemma.textOriginal,
    isCuratedSpecimen: false,
    stages,
  };
}
