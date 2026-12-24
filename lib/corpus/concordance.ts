/**
 * Classical Corpus Concordance Engine
 * Indexes and queries authentic textual citations from foundational classical
 * Arabic lexica (Lisān al-ʿArab, Tāj al-ʿArūs, Kitāb al-ʿAyn, Maqāyīs al-Lughah,
 * Asās al-Balāghah, and Ṣiḥāḥ al-Jawharī).
 */

import { normalizeArabic } from '../arabic/normalize';

export type ClassicalLexiconWork =
  | 'kitab_al_ayn'
  | 'jamharat_al_lugha'
  | 'maqayis_al_lugha'
  | 'al_sihah'
  | 'asas_al_balagha'
  | 'lisan_al_arab'
  | 'al_qamus_al_muhit'
  | 'taj_al_arus';

export type AttestationEra =
  | 'pre_islamic'
  | 'early_islamic'
  | 'umayyad'
  | 'abbasid'
  | 'andalusian'
  | 'post_classical'
  | 'modern';

export type CitationGenre =
  | 'poetry'
  | 'hadith_athar'
  | 'quranic'
  | 'prose'
  | 'lexicography'
  | 'proverb';

export interface ClassicalCitation {
  id: string;
  root: string;
  lemma: string;
  work: ClassicalLexiconWork;
  workTitleAr: string;
  authorAr: string;
  authorDeathHijri: number;
  era: AttestationEra;
  eraLabelAr: string;
  genre: CitationGenre;
  genreLabelAr: string;
  matchedExcerpt: string;
  targetStem: string;
  volume: string | number;
  page: string | number;
  poeticMeter: string | null;
  poetOrAttributed: string | null;
  fullContext: string;
  semanticTheme: string;
  entryPublicId: string | null;
}

export const LEXICON_WORKS_META: Record<
  ClassicalLexiconWork,
  {
    titleAr: string;
    authorAr: string;
    deathHijri: number;
    centuryHijri: number;
    descriptionAr: string;
  }
> = {
  kitab_al_ayn: {
    titleAr: 'كتاب العين',
    authorAr: 'الخليل بن أحمد الفراهيدي',
    deathHijri: 175,
    centuryHijri: 2,
    descriptionAr: 'أول معجم مبوب في تاريخ العربية، رُتب صوتياً بحسب مخارج الحروف.',
  },
  jamharat_al_lugha: {
    titleAr: 'جمهرة اللغة',
    authorAr: 'ابن دريد الأزدي',
    deathHijri: 321,
    centuryHijri: 4,
    descriptionAr: 'معجم ألفاظ مبني على الأبنية والتقاليب الصوتية مع إبراز اللهجات.',
  },
  maqayis_al_lugha: {
    titleAr: 'معجم مقاييس اللغة',
    authorAr: 'أحمد بن فارس القزويني',
    deathHijri: 395,
    centuryHijri: 4,
    descriptionAr: 'معجم تأصيلي فريد يربط مشتقات كل جذر بأصل أو أصلين دلاليين.',
  },
  al_sihah: {
    titleAr: 'الصحاح (تاج اللغة وصحاح العربية)',
    authorAr: 'إسماعيل بن حماد الجوهري',
    deathHijri: 393,
    centuryHijri: 4,
    descriptionAr: 'أول معجم مرتب حسب أواخر الكلمات (نظام القافية)، التزم ما صح عنده.',
  },
  asas_al_balagha: {
    titleAr: 'أساس البلاغة',
    authorAr: 'محمود بن عمر الزمخشري',
    deathHijri: 538,
    centuryHijri: 6,
    descriptionAr: 'معجم بلاغي يفصل الحقيقة عن المجاز واستعارات العرب في التعبير.',
  },
  lisan_al_arab: {
    titleAr: 'لسان العرب',
    authorAr: 'محمد بن مكرم بن منظور',
    deathHijri: 711,
    centuryHijri: 8,
    descriptionAr: 'أعظم موسوعة معجمية عربية جمعت أصول خمسة معاجم كبرى مع شواهدها.',
  },
  al_qamus_al_muhit: {
    titleAr: 'القاموس المحيط',
    authorAr: 'مجد الدين الفيروزآبادي',
    deathHijri: 817,
    centuryHijri: 9,
    descriptionAr: 'معجم شامل مكثف العبارة ذاع صيته حتى غدا اسمه مرادفاً للمعجم.',
  },
  taj_al_arus: {
    titleAr: 'تاج العروس من جواهر القاموس',
    authorAr: 'محمد مرتضى الزبيدي',
    deathHijri: 1205,
    centuryHijri: 13,
    descriptionAr: 'أكبر معجم موسوعي في تاريخ العربية، استقصى شواهد اللسان والقاموس.',
  },
};

export const ERA_META: Record<AttestationEra, { labelAr: string; centurySpan: string }> = {
  pre_islamic: { labelAr: 'العصر الجاهلي', centurySpan: 'قبل الهجرة — حتى 622م' },
  early_islamic: { labelAr: 'صدر الإسلام', centurySpan: '1 – 40 هـ / 622 – 661م' },
  umayyad: { labelAr: 'العصر الأموي', centurySpan: '41 – 132 هـ / 661 – 750م' },
  abbasid: { labelAr: 'العصر العباسي', centurySpan: '132 – 656 هـ / 750 – 1258م' },
  andalusian: { labelAr: 'العصر الأندلسي', centurySpan: '138 – 897 هـ / 756 – 1492م' },
  post_classical: { labelAr: 'العصور المتأخرة', centurySpan: '656 – 1213 هـ / 1258 – 1798م' },
  modern: { labelAr: 'العصر الحديث', centurySpan: 'منذ 1213 هـ / 1798م' },
};

export const GENRE_META: Record<CitationGenre, { labelAr: string }> = {
  poetry: { labelAr: 'شاهد شعري' },
  hadith_athar: { labelAr: 'حديث وأثر' },
  quranic: { labelAr: 'شاهد قرآني وقراءات' },
  prose: { labelAr: 'نثر فصيح وخطب' },
  lexicography: { labelAr: 'شرح معجمي وتأصيل' },
  proverb: { labelAr: 'مثل سائر' },
};

export const CLASSICAL_CITATIONS_CORPUS: ClassicalCitation[] = [
  // --- ك ت ب (ACL-LEX-000001) ---
  {
    id: 'ACL-CIT-001001',
    root: 'ك ت ب',
    lemma: 'كِتَاب',
    work: 'maqayis_al_lugha',
    workTitleAr: 'معجم مقاييس اللغة',
    authorAr: 'ابن فارس',
    authorDeathHijri: 395,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'الكاف والتاء والباء أصلٌ صحيحٌ واحدٌ يدل على جَمْعِ شيءٍ إلى شيء؛ ومنه الكِتابُ والكِتابة.',
    targetStem: 'الكِتَاب',
    volume: '5',
    page: '158',
    poeticMeter: null,
    poetOrAttributed: 'ابن فارس',
    fullContext:
      'قال ابن فارس: الكاف والتاء والباء أصلٌ صحيحٌ واحدٌ يدل على جَمْعِ شيءٍ إلى شيء؛ ومنه الكِتابُ والكِتابة، يقال: كتبتُ السقاءَ إذا خرزتَه وجمعتَ بين شفتيه.',
    semanticTheme: 'أصل الجمع والضم المادي قبل التدوين الخطي',
    entryPublicId: 'ACL-LEX-000001',
  },
  {
    id: 'ACL-CIT-001002',
    root: 'ك ت ب',
    lemma: 'كِتَاب',
    work: 'lisan_al_arab',
    workTitleAr: 'لسان العرب',
    authorAr: 'ابن منظور',
    authorDeathHijri: 711,
    era: 'pre_islamic',
    eraLabelAr: 'العصر الجاهلي',
    genre: 'poetry',
    genreLabelAr: 'شاهد شعري',
    matchedExcerpt: 'أَلَفَّتْ صَحيفَةَ كَتْبٍ فِيهِ صَحِيفَتُها ... كَمَا يُلَفُّ بِأَيْدِي كَاتِبٍ صُحُفُ',
    targetStem: 'كَاتِبٍ',
    volume: '1',
    page: '698',
    poeticMeter: 'بحر الطويل',
    poetOrAttributed: 'المتلمس الضبعي',
    fullContext:
      'أنشد ابن منظور للمتلمس الضبعي في صحيفته المشهورة: أَلَفَّتْ صَحيفَةَ كَتْبٍ فِيهِ صَحِيفَتُها ... كَمَا يُلَفُّ بِأَيْدِي كَاتِبٍ صُحُفُ، دلالة على رسوخ مادة الكاتب والصحف في التدوين.',
    semanticTheme: 'الكتابة في الرق والصحائف المخطوطة',
    entryPublicId: 'ACL-LEX-000001',
  },
  {
    id: 'ACL-CIT-001003',
    root: 'ك ت ب',
    lemma: 'كِتَاب',
    work: 'kitab_al_ayn',
    workTitleAr: 'كتاب العين',
    authorAr: 'الخليل بن أحمد الفراهيدي',
    authorDeathHijri: 175,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'الكِتابُ مَعْروفٌ، والجمعُ كُتُبٌ وكُتْبٌ، واكْتَتَبَ الرجلُ: اسْتَكْتَبَ كِتاباً.',
    targetStem: 'الكِتَابُ',
    volume: '5',
    page: '343',
    poeticMeter: null,
    poetOrAttributed: 'الخليل بن أحمد',
    fullContext:
      'قال الليث عن الخليل: الكِتابُ مَعْروفٌ، والجمعُ كُتُبٌ وكُتْبٌ، واكْتَتَبَ فلانٌ فلاناً إذا جعله في ديوان الجند، واكْتَتَبَ الرجلُ: اسْتَكْتَبَ كِتاباً.',
    semanticTheme: 'المؤلف المقروء والديوان الإداري',
    entryPublicId: 'ACL-LEX-000001',
  },
  {
    id: 'ACL-CIT-001004',
    root: 'ك ت ب',
    lemma: 'كِتَاب',
    work: 'asas_al_balagha',
    workTitleAr: 'أساس البلاغة',
    authorAr: 'الزمخشري',
    authorDeathHijri: 538,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'prose',
    genreLabelAr: 'نثر فصيح وخطب',
    matchedExcerpt: 'ومن المجاز: كتب الله عليك كذا أي فرضه وأوجبه، وهذا كتاب الله.',
    targetStem: 'كَتَبَ',
    volume: '1',
    page: '112',
    poeticMeter: null,
    poetOrAttributed: 'الزمخشري',
    fullContext:
      'قال الزمخشري: ومن الحقيقة كتبتُ بالقلم. ومن المجاز: كتب الله عليك كذا أي فرضه وأثبته، وتكاتب العبد ومولاه، وخرجت الكَتيبة وهي الجيش لجمعه واجتماعه.',
    semanticTheme: 'الفريضة والعهد المكتوب والكتيبة العسكرية',
    entryPublicId: 'ACL-LEX-000001',
  },

  // --- ب ي ن (ACL-LEX-000017) ---
  {
    id: 'ACL-CIT-002001',
    root: 'ب ي ن',
    lemma: 'بَيَان',
    work: 'maqayis_al_lugha',
    workTitleAr: 'معجم مقاييس اللغة',
    authorAr: 'ابن فارس',
    authorDeathHijri: 395,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'الباء والياء والنون أصلان: أحدهما وُضوحُ الشيء وانكشافُه، والآخرُ فِراقُه وبُعْدُه.',
    targetStem: 'البَيَان',
    volume: '1',
    page: '302',
    poeticMeter: null,
    poetOrAttributed: 'ابن فارس',
    fullContext:
      'قال ابن فارس: الباء والياء والنون أصلان: أحدهما وُضوحُ الشيء وانكشافُه، والآخرُ فِراقُه وبُعْدُه. فالأول: البَيَان، وهو الإفصاح عن الشيء حتى يتضح للمخاطب.',
    semanticTheme: 'ثنائية الانكشاف والإيضاح مقابل البينونة والافتراق',
    entryPublicId: 'ACL-LEX-000017',
  },
  {
    id: 'ACL-CIT-002002',
    root: 'ب ي ن',
    lemma: 'بَيَان',
    work: 'lisan_al_arab',
    workTitleAr: 'لسان العرب',
    authorAr: 'ابن منظور',
    authorDeathHijri: 711,
    era: 'early_islamic',
    eraLabelAr: 'صدر الإسلام',
    genre: 'hadith_athar',
    genreLabelAr: 'حديث وأثر',
    matchedExcerpt: 'إِنَّ مِنَ البَيَانِ لَسِحْراً، شَبَّهَ البَيَانَ بِالسِّحْرِ لِاسْتِمَالَةِ القُلُوبِ.',
    targetStem: 'البَيَانِ',
    volume: '13',
    page: '70',
    poeticMeter: null,
    poetOrAttributed: 'الحديث النبوي الشريف',
    fullContext:
      'روي في الحديث: إنَّ من البيان لسحراً. قال أبو عبيد: معناه أن الرجل يكون عليه الحق، فيكون ألحن بحجته من خصمه فيسحر القوم ببيانه فيقضى له.',
    semanticTheme: 'الفصاحة وقوة التأثير البلاغي في النفوس',
    entryPublicId: 'ACL-LEX-000017',
  },
  {
    id: 'ACL-CIT-002003',
    root: 'ب ي ن',
    lemma: 'بَيَان',
    work: 'asas_al_balagha',
    workTitleAr: 'أساس البلاغة',
    authorAr: 'الزمخشري',
    authorDeathHijri: 538,
    era: 'umayyad',
    eraLabelAr: 'العصر الأموي',
    genre: 'poetry',
    genreLabelAr: 'شاهد شعري',
    matchedExcerpt: 'وكائنْ تَرَى مِنْ صَامِتٍ لَكَ مُعْجِبٍ ... زِيَادَتُهُ أَو نَقْصُهُ فِي التَّكَلُّمِ ... لِسَانُ الفَتَى نِصْفٌ ونِصْفٌ فُؤَادُهُ',
    targetStem: 'البَيَان',
    volume: '1',
    page: '78',
    poeticMeter: 'بحر الطويل',
    poetOrAttributed: 'زهير بن أبي سلمى',
    fullContext:
      'استشهد الزمخشري ببيت زهير في دلالة البيان الصادق على جوهر المرء: لسانُ الفتى نصفٌ ونصفٌ فؤادُه ... فلم يَبْقَ إلا صورةُ اللحمِ والدَّمِ.',
    semanticTheme: 'البلاغة كمعيار لإنسانية الفتى وعقله',
    entryPublicId: 'ACL-LEX-000017',
  },

  // --- ع ل م (ACL-LEX-000014) ---
  {
    id: 'ACL-CIT-003001',
    root: 'ع ل م',
    lemma: 'عِلْم',
    work: 'maqayis_al_lugha',
    workTitleAr: 'معجم مقاييس اللغة',
    authorAr: 'ابن فارس',
    authorDeathHijri: 395,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'العين واللام والميم أصلٌ صحيحٌ واحدٌ يدل على أثرٍ في الشيء يَتميَّز به عن غيره.',
    targetStem: 'عِلْم',
    volume: '4',
    page: '109',
    poeticMeter: null,
    poetOrAttributed: 'ابن فارس',
    fullContext:
      'قال ابن فارس: العين واللام والميم أصلٌ صحيحٌ يدل على أثرٍ في الشيء يتميز به عن غيره؛ ومنه العَلَمُ وهو الجبل، وعلامةُ الطريق، والعِلْمُ نقيض الجهل لأنه علامة تميز الحق.',
    semanticTheme: 'الأمارة والأثر الدال على الشيء قبل التحول للمعرفة الذهنية',
    entryPublicId: 'ACL-LEX-000014',
  },
  {
    id: 'ACL-CIT-003002',
    root: 'ع ل م',
    lemma: 'عِلْم',
    work: 'lisan_al_arab',
    workTitleAr: 'لسان العرب',
    authorAr: 'ابن منظور',
    authorDeathHijri: 711,
    era: 'pre_islamic',
    eraLabelAr: 'العصر الجاهلي',
    genre: 'poetry',
    genreLabelAr: 'شاهد شعري',
    matchedExcerpt: 'وَإِنَّ صَخْراً لَتَأْتَمُّ الهُدَاةُ بِهِ ... كَأَنَّهُ عَلَمٌ فِي رَأْسِهِ نَارُ',
    targetStem: 'عَلَمٌ',
    volume: '12',
    page: '417',
    poeticMeter: 'بحر البسيط',
    poetOrAttributed: 'الخنساء',
    fullContext:
      'أنشد ابن منظور للخنساء في رثاء صخر: كأنَّه عَلَمٌ في رأسه نارُ، مبيناً أن الأصل في العلم هو الجبل الشاهق الذي يُهتدى به.',
    semanticTheme: 'العلم بمعنى الجبل والمنار الهادي في الصحراء',
    entryPublicId: 'ACL-LEX-000014',
  },

  // --- ح ك م (ACL-LEX-000010) ---
  {
    id: 'ACL-CIT-004001',
    root: 'ح ك م',
    lemma: 'حِكْمَة',
    work: 'maqayis_al_lugha',
    workTitleAr: 'معجم مقاييس اللغة',
    authorAr: 'ابن فارس',
    authorDeathHijri: 395,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'الحاء والكاف والميم أصلٌ واحدٌ وهو المَنْع، وأول ذلك الحَكَمَةُ وهي حديدة اللجام.',
    targetStem: 'حِكْمَة',
    volume: '2',
    page: '91',
    poeticMeter: null,
    poetOrAttributed: 'ابن فارس',
    fullContext:
      'قال ابن فارس: الحاء والكاف والميم أصلٌ يدل على المَنْع؛ ومنه حَكَمَة اللجام لأنها تمنع الدابة من الجِماح، والحِكمةُ تمنع صاحبَها من الجهل والزلل.',
    semanticTheme: 'أصل المنع والردع الحسي قبل السداد العقلي والتشريعي',
    entryPublicId: 'ACL-LEX-000010',
  },
  {
    id: 'ACL-CIT-004002',
    root: 'ح ك م',
    lemma: 'حِكْمَة',
    work: 'al_sihah',
    workTitleAr: 'الصحاح',
    authorAr: 'الجوهري',
    authorDeathHijri: 393,
    era: 'pre_islamic',
    eraLabelAr: 'العصر الجاهلي',
    genre: 'poetry',
    genreLabelAr: 'شاهد شعري',
    matchedExcerpt: 'أَبَنِي حَنِيفَةَ أَحْكِمُوا سُفَهَاءَكُمْ ... إِنِّي أَخَافُ عَلَيْكُمْ أَنْ أَغْضَبَا',
    targetStem: 'أَحْكِمُوا',
    volume: '5',
    page: '1894',
    poeticMeter: 'بحر الكامل',
    poetOrAttributed: 'جرير',
    fullContext:
      'استشهد الجوهري بقول جرير: أحكموا سفهاءكم أي امنعوهم، وأحكمتُ الشيء إذا أتقنته فامتنع من الفساد.',
    semanticTheme: 'كف السفيه وإتقان الشيء لمنع الاضطراب',
    entryPublicId: 'ACL-LEX-000010',
  },

  // --- ش ع ر (ACL-LEX-000015) ---
  {
    id: 'ACL-CIT-005001',
    root: 'ش ع ر',
    lemma: 'شَاعِر',
    work: 'taj_al_arus',
    workTitleAr: 'تاج العروس',
    authorAr: 'المرتضى الزبيدي',
    authorDeathHijri: 1205,
    era: 'post_classical',
    eraLabelAr: 'العصور المتأخرة',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'سُمِّيَ الشَّاعِرُ شَاعِراً لِفِطْنَتِهِ ودِقَّةِ إِدْرَاكِهِ لِمَا لَا يُدْرِكُهُ غَيْرُهُ.',
    targetStem: 'شَاعِر',
    volume: '12',
    page: '230',
    poeticMeter: null,
    poetOrAttributed: 'المرتضى الزبيدي',
    fullContext:
      'قال الزبيدي في تاج العروس: شَعَرَ بالشيء يَشْعُرُ به شِعْراً: عَلِمَه وفَطِنَ له، وسُمي الشاعر شاعراً لفطنته ولأنه يشعر بما لا يشعر به غيره ثم غلب على منظوم القول الموزون المقفى.',
    semanticTheme: 'التحول من الفطنة والحس الباطن إلى صناعة النظم والقوافي',
    entryPublicId: 'ACL-LEX-000015',
  },

  // --- ق ه و (ACL-LEX-000012) — E4 Disputed Etymology ---
  {
    id: 'ACL-CIT-006001',
    root: 'ق ه و',
    lemma: 'قَهْوَة',
    work: 'lisan_al_arab',
    workTitleAr: 'لسان العرب',
    authorAr: 'ابن منظور',
    authorDeathHijri: 711,
    era: 'abbasid',
    eraLabelAr: 'العصر العباسي',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'القَهْوَةُ: الخَمْرُ، يُقال: سُمِّيَتْ بِذَلِكَ لِأَنَّهَا تُقْهِي شَارِبَهَا عَنِ الطَّعَامِ أَيْ تَصْرِفُ شَهْوَتَهُ.',
    targetStem: 'القَهْوَةُ',
    volume: '15',
    page: '204',
    poeticMeter: null,
    poetOrAttributed: 'ابن منظور',
    fullContext:
      'قال ابن منظور: القهوة: الخمر، سميت بذلك لأنها تُقهي شاربها عن الطعام أي تذهب بشهوته وتشغله عنها. وهذا أصل الاستعمال التراثي قبل ظهور مشروب البن في القرن العاشر الهجري.',
    semanticTheme: 'الاستعمال الكلاسيكي للدلالة على الإقهاء وتثبيط الشهية',
    entryPublicId: 'ACL-LEX-000012',
  },
  {
    id: 'ACL-CIT-006002',
    root: 'ق ه و',
    lemma: 'قَهْوَة',
    work: 'taj_al_arus',
    workTitleAr: 'تاج العروس',
    authorAr: 'المرتضى الزبيدي',
    authorDeathHijri: 1205,
    era: 'post_classical',
    eraLabelAr: 'العصور المتأخرة',
    genre: 'lexicography',
    genreLabelAr: 'شرح معجمي وتأصيل',
    matchedExcerpt: 'ثم أُطْلِقَتْ القَهْوَةُ في اصطلاح المتأخرين على هذا المشروبِ المَعْروفِ المُتَّخَذِ من البُنّ المجلوبِ من اليمن.',
    targetStem: 'القَهْوَةُ',
    volume: '39',
    page: '372',
    poeticMeter: null,
    poetOrAttributed: 'المرتضى الزبيدي',
    fullContext:
      'سجل الزبيدي في تاج العروس التطور الاصطلاحي المتأخر: "والقهوة اليوم في عرف الناس هذا الشراب المطبوخ من حب البن، سمي به تيمناً باسم الخمر أو لكونه يقهي عن النوم والكسل".',
    semanticTheme: 'الانتقال الدلالي والتاريخي إلى مشروب البن اليمني (E4 تحكيم معجمي)',
    entryPublicId: 'ACL-LEX-000012',
  },
];

export interface ConcordanceFilterOptions {
  query?: string;
  root?: string;
  work?: ClassicalLexiconWork | 'all';
  era?: AttestationEra | 'all';
  genre?: CitationGenre | 'all';
  poeticOnly?: boolean;
}

export interface ConcordanceSearchResult {
  total: number;
  items: ClassicalCitation[];
  facets: {
    byWork: Record<string, number>;
    byEra: Record<string, number>;
    byGenre: Record<string, number>;
  };
}

export function searchConcordance(options: ConcordanceFilterOptions = {}): ConcordanceSearchResult {
  const q = options.query?.trim() ? normalizeArabic(options.query.trim(), { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase() : '';
  const rootFilter = options.root?.trim() ? normalizeArabic(options.root.trim(), { stripDiacritics: true }).toLowerCase() : '';

  const filtered = CLASSICAL_CITATIONS_CORPUS.filter((c) => {
    if (options.work && options.work !== 'all' && c.work !== options.work) return false;
    if (options.era && options.era !== 'all' && c.era !== options.era) return false;
    if (options.genre && options.genre !== 'all' && c.genre !== options.genre) return false;
    if (options.poeticOnly && c.genre !== 'poetry') return false;

    if (rootFilter) {
      const normRoot = normalizeArabic(c.root, { stripDiacritics: true }).toLowerCase();
      if (!normRoot.includes(rootFilter) && !normRoot.replace(/\s+/g, '').includes(rootFilter.replace(/\s+/g, ''))) {
        return false;
      }
    }

    if (q) {
      const normExcerpt = normalizeArabic(c.matchedExcerpt, { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase();
      const normContext = normalizeArabic(c.fullContext, { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase();
      const normAuthor = normalizeArabic(c.authorAr, { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase();
      const normPoet = c.poetOrAttributed ? normalizeArabic(c.poetOrAttributed, { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase() : '';
      const normTheme = normalizeArabic(c.semanticTheme, { stripDiacritics: true, normalizeAlef: true, normalizeYa: true }).toLowerCase();

      const matched =
        normExcerpt.includes(q) ||
        normContext.includes(q) ||
        normAuthor.includes(q) ||
        normPoet.includes(q) ||
        normTheme.includes(q);
      if (!matched) return false;
    }

    return true;
  });

  const byWork: Record<string, number> = {};
  const byEra: Record<string, number> = {};
  const byGenre: Record<string, number> = {};

  for (const c of filtered) {
    byWork[c.work] = (byWork[c.work] ?? 0) + 1;
    byEra[c.era] = (byEra[c.era] ?? 0) + 1;
    byGenre[c.genre] = (byGenre[c.genre] ?? 0) + 1;
  }

  return {
    total: filtered.length,
    items: filtered,
    facets: { byWork, byEra, byGenre },
  };
}

export function getCitationsByRoot(rootText: string): ClassicalCitation[] {
  const norm = normalizeArabic(rootText, { stripDiacritics: true }).replace(/\s+/g, '');
  return CLASSICAL_CITATIONS_CORPUS.filter(
    (c) => normalizeArabic(c.root, { stripDiacritics: true }).replace(/\s+/g, '') === norm
  );
}

export function getCitationsByEntryPublicId(publicId: string): ClassicalCitation[] {
  return CLASSICAL_CITATIONS_CORPUS.filter((c) => c.entryPublicId === publicId);
}

export function formatAcademicCitation(
  citation: ClassicalCitation,
  format: 'traditional' | 'apa' | 'chicago' = 'traditional'
): string {
  if (format === 'apa') {
    return `${citation.authorAr}. (${citation.authorDeathHijri} هـ). ${citation.workTitleAr} (ج ${citation.volume}، ص ${citation.page}). المعجم العربي الشامل (ACL v1.0).`;
  }
  if (format === 'chicago') {
    return `${citation.authorAr}، ${citation.workTitleAr}، تحرير مدونة الشواهد المعجمية، مج ${citation.volume}، ص ${citation.page} (ACL-ID: ${citation.id}).`;
  }
  return `«${citation.matchedExcerpt}» — ${citation.authorAr}، ${citation.workTitleAr}، مج ${citation.volume}، ص ${citation.page}.`;
}

export function getConcordanceStats() {
  const uniqueRoots = new Set(CLASSICAL_CITATIONS_CORPUS.map((c) => c.root)).size;
  const uniqueWorks = new Set(CLASSICAL_CITATIONS_CORPUS.map((c) => c.work)).size;
  const poeticVerses = CLASSICAL_CITATIONS_CORPUS.filter((c) => c.genre === 'poetry').length;

  return {
    totalCitations: CLASSICAL_CITATIONS_CORPUS.length,
    uniqueRoots,
    uniqueWorks,
    poeticVerses,
  };
}
