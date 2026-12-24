import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { buildArabicSearchKeys, normalizeArabicRoot } from '@/lib/arabic/normalize';

function uid(): string {
  return crypto.randomUUID();
}

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const countRow = db
    .prepare('SELECT COUNT(*) as c FROM lexical_entry')
    .get() as { c: number };
  if (countRow.c > 0) return;

  db.exec('BEGIN');
  try {
    // 1. Controlled Taxonomy Vocabularies (domains, registers, periods, regions, varieties)
    const tags: Array<[string, string, string, string, string]> = [
      ['domain', 'language', 'اللغة واللسانيات', 'Language & Linguistics', 'المصطلحات اللغوية والنحوية والمعجمية'],
      ['domain', 'education', 'التعليم والتربية', 'Education', 'المفردات التربوية والأكاديمية'],
      ['domain', 'publishing', 'النشر والتأليف', 'Publishing', 'صناعة الكتاب والنشر'],
      ['domain', 'anatomy', 'التشريح والطب', 'Anatomy & Medicine', 'أعضاء الجسم والعلوم الطبية'],
      ['domain', 'geography', 'الجغرافيا والطبيعة', 'Geography & Nature', 'المعالم الجغرافية والظواهر الطبيعية'],
      ['domain', 'technology', 'التقنية والحوسبة', 'Technology & Computing', 'المصطلحات الرقمية والحاسوبية'],
      ['domain', 'philosophy', 'الفلسفة والفكر', 'Philosophy', 'المفاهيم الفلسفية والمعرفية'],
      ['domain', 'law', 'القانون والسياسة', 'Law & Governance', 'المصطلحات الحقوقية والإدارية'],
      ['domain', 'communication', 'التواصل والإعلام', 'Communication', 'الخطاب والإعلام والتخاطب'],
      ['domain', 'agriculture', 'الزراعة والبيئة', 'Agriculture & Environment', 'الزراعة والنباتات والبيئة'],
      ['register', 'standard', 'فصحى معاصرة', 'Modern Standard', 'العربية الفصحى المعاصرة'],
      ['register', 'classical', 'فصحى تراثية', 'Classical Arabic', 'الاستعمال التراثي الكلاسيكي'],
      ['register', 'literary', 'أدبي', 'Literary', 'الاستعمال الأدبي والبلاغي'],
      ['register', 'colloquial', 'دارج / محكي', 'Colloquial', 'اللهجات المحكية اليومية'],
      ['register', 'technical', 'اصطلاحي تخصصي', 'Technical', 'الاستعمال العلمي التخصصي'],
      ['register', 'historical', 'تاريخي', 'Historical', 'استعمال ارتبط بعصر تاريخي محدد'],
      ['period', 'pre_islamic', 'العصر الجاهلي', 'Pre-Islamic', 'ما قبل الإسلام'],
      ['period', 'classical_era', 'العصر الكلاسيكي', 'Classical Era', 'القرون الهجرية الأولى إلى العصر العباسي'],
      ['period', 'modern', 'العصر الحديث', 'Modern Era', 'من القرن التاسع عشر حتى اليوم'],
      ['period', 'contemporary', 'المعاصر', 'Contemporary', 'الاستعمال الجاري حالياً'],
      ['region', 'yemen', 'اليمن', 'Yemen', 'الجمهورية اليمنية والمناطق اليمنية'],
      ['region', 'saudi_arabia', 'السعودية / الجزيرة العربية', 'Arabian Peninsula', 'المملكة العربية السعودية والجزيرة العربية'],
      ['region', 'egypt', 'مصر', 'Egypt', 'جمهورية مصر العربية'],
      ['region', 'levant', 'بلاد الشام', 'Levant', 'سوريا ولبنان والأردن وفلسطين'],
      ['region', 'maghreb', 'المغرب العربي', 'Maghreb', 'تونس والجزائر والمغرب وليبيا وموريتانيا'],
      ['region', 'gulf', 'الخليج العربي', 'Arabian Gulf', 'دول الخليج العربي'],
      ['variety', 'msa', 'الفصحى المعاصرة', 'Modern Standard Arabic', 'اللغة العربية المعيارية الحديثة'],
      ['variety', 'yemeni', 'اللهجات اليمنية', 'Yemeni Arabic', 'التنوع اللهجي في اليمن'],
      ['variety', 'gulf_arabic', 'اللهجات الخليجية', 'Gulf Arabic', 'اللهجات المحكية في الخليج'],
      ['variety', 'egyptian', 'اللهجة المصرية', 'Egyptian Arabic', 'العامية المصرية'],
      ['variety', 'levantine', 'اللهجة الشامية', 'Levantine Arabic', 'اللهجات الشامية'],
    ];

    const insertTag = db.prepare(
      `INSERT OR IGNORE INTO tag(id, vocabulary, code, label_ar, label_en, description_ar)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const tagIdMap = new Map<string, string>();
    for (const [vocab, code, labelAr, labelEn, descAr] of tags) {
      const id = uid();
      insertTag.run(id, vocab, code, labelAr, labelEn, descAr);
      tagIdMap.set(`${vocab}:${code}`, id);
    }

    // 2. Registered Sources (clearly distinguishing specifications & real public-domain titles without inventing quotations)
    const sources: Array<{
      publicId: string;
      type: string;
      title: string;
      creator: string;
      publisher: string;
      year: number | null;
      url: string | null;
      rights: string;
      license: string;
      citation: string;
      reliability: string;
    }> = [
      {
        publicId: 'ACL-SRC-000001',
        type: 'archive',
        title: 'مواصفات المعجم العربي الشامل ACL v1.0 (المستودع التأسيسي)',
        creator: 'داؤود البركاني (مشروع ACL)',
        publisher: 'GitHub / arabic-comprehensive-lexicon',
        year: 2026,
        url: 'https://github.com/dawoodalbarakani/arabic-comprehensive-lexicon',
        rights: 'open_license',
        license: 'Project Specification Draft',
        citation: 'Arabic Comprehensive Lexicon (ACL), ACL-ENTRY-001 & ACL-DATA-001 v1.0 Draft, 2026.',
        reliability: 'مرجع بنيوي أساسي للنماذج الأربعة الأولية في المنصة.',
      },
      {
        publicId: 'ACL-SRC-000002',
        type: 'dictionary',
        title: 'لسان العرب (إحالة معجمية عامة — غير منقول نصاً في بيانات العرض)',
        creator: 'ابن منظور الأنصاري (ت 711 هـ)',
        publisher: 'مصدر تراثي كلاسيكي',
        year: 1311,
        url: null,
        rights: 'public_domain',
        license: 'Public Domain',
        citation: 'ابن منظور، لسان العرب. (مُدرج كمرجع ببليوغرافي للربط التوثيقي المستقبلي؛ لا تُنسب إليه نصوص غير محققة).',
        reliability: 'معجم تاريخي كلاسيكي عالي الموثوقية عند التحقق المباشر من الطبعة والموضع.',
      },
      {
        publicId: 'ACL-SRC-000003',
        type: 'dictionary',
        title: 'مقاييس اللغة (إحالة معجمية عامة للاشتقاق والأصول)',
        creator: 'أحمد بن فارس (ت 395 هـ)',
        publisher: 'مصدر تراثي كلاسيكي',
        year: 1004,
        url: null,
        rights: 'public_domain',
        license: 'Public Domain',
        citation: 'ابن فارس، معجم مقاييس اللغة. (مُدرج كمرجع ببليوغرافي فقط دون اختلاق اقتباسات).',
        reliability: 'مرجع رئيسي في تقصّي الأصول المعنوية للجذور الثلاثية.',
      },
      {
        publicId: 'ACL-SRC-000004',
        type: 'corpus',
        title: 'سجل أمثلة تحريرية توضيحية (بيانات عرض ACL)',
        creator: 'فريق التحرير التجريبي',
        publisher: 'بيئة العرض المحلية ACL',
        year: 2026,
        url: null,
        rights: 'open_license',
        license: 'Demo Editorial Data',
        citation: 'ACL Demo Editorial Corpus — أمثلة محررة للتوضيح البنيوي وليست شواهد تاريخية.',
        reliability: 'أمثلة تعليمية لتوضيح المعنى فقط؛ لا تثبت وحدها تاريخ الاستعمال.',
      },
    ];

    const sourceIdMap = new Map<string, string>();
    const insertSource = db.prepare(
      `INSERT INTO source(
        id, public_id, source_type, title, creator, publisher, publication_year,
        url, rights_status, license_name, citation, reliability_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of sources) {
      const id = uid();
      insertSource.run(
        id, s.publicId, s.type, s.title, s.creator, s.publisher,
        s.year, s.url, s.rights, s.license, s.citation, s.reliability
      );
      sourceIdMap.set(s.publicId, id);
    }

    // Helper for roots
    const rootIdMap = new Map<string, string>();
    let rootCounter = 1;
    const ensureRoot = (raw: string): string => {
      const norm = normalizeArabicRoot(raw);
      const existing = rootIdMap.get(norm.compact);
      if (existing) return existing;
      const id = uid();
      const pubId = `ACL-RT-${String(rootCounter++).padStart(6, '0')}`;
      db.prepare(
        `INSERT INTO root(id, public_id, root_text, search_key, language_code, root_type)
         VALUES (?, ?, ?, ?, 'ar', ?)`
      ).run(id, pubId, norm.display, norm.compact, norm.rootType);
      rootIdMap.set(norm.compact, id);
      return id;
    };

    interface SeedEntry {
      publicId: string;
      entryType: 'word' | 'multiword_expression' | 'idiom';
      status: string;
      lemma: string;
      transliteration?: string;
      displayDiacritics?: boolean;
      pos: string[];
      root?: string | null;
      rootCertainty?: 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
      pattern?: string | null;
      ipa?: string;
      variety?: string;
      forms?: Array<{
        text: string;
        type: string;
        features?: Record<string, string | number | boolean | null>;
        register?: string;
        region?: string;
      }>;
      senses: Array<{
        label?: string;
        ar: string;
        en: string;
        usageNote?: string;
        pos?: string;
        status?: string;
        domains?: string[];
        registers?: string[];
        periods?: string[];
        regions?: string[];
        examples?: Array<{ text: string; translation?: string }>;
      }>;
      etymology: {
        classification: string;
        certainty: 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
        explanation: string;
        sourceLanguage?: string;
        sourceForm?: string;
        competing?: string[];
      };
      sourcePublicIds: string[];
      isDemo?: boolean;
      note: string;
    }

    const seedEntries: SeedEntry[] = [
      // Exact 4 structural examples from upstream dawoodalbarakani/arabic-comprehensive-lexicon
      {
        publicId: 'ACL-LEX-000001',
        entryType: 'word',
        status: 'published',
        lemma: 'كِتاب',
        transliteration: 'kitāb',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ك ت ب',
        rootCertainty: 'E1',
        pattern: 'فِعال',
        ipa: '/kiˈtaːb/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'كُتُب', type: 'inflected', features: { number: 'plural', gender: 'masculine' } },
          { text: 'كِتابان', type: 'inflected', features: { number: 'dual', case: 'nominative' } },
        ],
        senses: [
          {
            label: 'المجلّد المكتوب',
            ar: 'مجموعة من الأوراق أو الصفحات المكتوبة أو المطبوعة والمثبتة بعضها إلى بعض في مجلد أو غلاف.',
            en: 'A set of written or printed pages bound together.',
            domains: ['publishing', 'education'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'قرأ الطالب كتاباً في النحو.', translation: 'The student read a book on grammar.' }],
          },
          {
            label: 'الرسالة أو الوثيقة المكتوبة',
            ar: 'نص مكتوب يوجَّه من جهة إلى أخرى لإثبات حكم أو إبلاغ خبر أو عهد.',
            en: 'A written letter, charter, or official missive.',
            domains: ['law', 'communication'],
            registers: ['classical', 'literary'],
            periods: ['classical_era'],
            status: 'published',
            examples: [{ text: 'أرسل الحاكم كتاباً رسمياً إلى الوالي.', translation: 'The ruler sent an official missive to the governor.' }],
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E1',
          explanation: 'يرتبط بالجذر العربي ك ت ب الدال على الجمع والتسجيل والخط.',
        },
        sourcePublicIds: ['ACL-SRC-000001', 'ACL-SRC-000004'],
        isDemo: false,
        note: 'مبني على مثال ACL-LEX-000001 في المستودع التأسيسي.',
      },
      {
        publicId: 'ACL-LEX-000002',
        entryType: 'word',
        status: 'published',
        lemma: 'كَتَبَ',
        transliteration: 'kataba',
        displayDiacritics: true,
        pos: ['verb'],
        root: 'ك ت ب',
        rootCertainty: 'E1',
        pattern: 'فَعَلَ',
        ipa: '/ˈkataba/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'يَكْتُبُ', type: 'inflected', features: { tense: 'present', person: 'third', number: 'singular', gender: 'masculine' } },
          { text: 'اُكْتُبْ', type: 'inflected', features: { mood: 'imperative', person: 'second', number: 'singular' } },
          { text: 'كِتابة', type: 'derived', features: { category: 'masdar' } },
        ],
        senses: [
          {
            label: 'تدوين الحروف',
            ar: 'خطّ حروفاً أو كلماتٍ لتسجيل كلام أو معلومات على سطح أو وسيط.',
            en: 'To form letters or words to record language or information.',
            domains: ['language', 'communication'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'كتب الباحث نتائج التجربة.', translation: 'The researcher wrote down the results of the experiment.' }],
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E1',
          explanation: 'أصل فعلي ثلاثي مجرد من الجذر ك ت ب.',
        },
        sourcePublicIds: ['ACL-SRC-000001', 'ACL-SRC-000004'],
        isDemo: false,
        note: 'مبني على مثال ACL-LEX-000002 في المستودع التأسيسي.',
      },
      {
        publicId: 'ACL-LEX-000003',
        entryType: 'word',
        status: 'published',
        lemma: 'عَيْن',
        transliteration: 'ʿayn',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ع ي ن',
        rootCertainty: 'E2',
        pattern: 'فَعْل',
        ipa: '/ʕajn/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'عُيون', type: 'inflected', features: { number: 'plural', type: 'broken' } },
          { text: 'أَعْيُن', type: 'inflected', features: { number: 'plural', type: 'paucity' } },
        ],
        senses: [
          {
            label: 'عضو الإبصار',
            ar: 'عضو في الجسم يُبصر به الإنسان وكثير من الحيوان.',
            en: 'The organ of sight.',
            domains: ['anatomy'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'حافظْ على سلامة العين من الإجهاد.', translation: 'Protect your eyes from strain.' }],
          },
          {
            label: 'نبع الماء',
            ar: 'مورد ماء طبيعي ينبع من الأرض.',
            en: 'A natural spring of water.',
            domains: ['geography'],
            registers: ['standard', 'literary'],
            status: 'published',
            examples: [{ text: 'جرت عينٌ عذبةٌ في أسفل الوادي.', translation: 'A fresh spring flowed at the bottom of the valley.' }],
          },
          {
            label: 'الجاسوس',
            ar: 'شخص يراقب جهة أو جماعة وينقل أخبارها إلى غيرها خفيةً.',
            en: 'A spy who secretly observes and reports information.',
            domains: ['law'],
            registers: ['historical', 'literary'],
            periods: ['classical_era'],
            status: 'published',
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E2',
          explanation: 'لفظ سامي مشترك متعدد الدلالات؛ مثال بنيوي على فصل المعاني.',
        },
        sourcePublicIds: ['ACL-SRC-000001'],
        isDemo: false,
        note: 'مبني على مثال ACL-LEX-000003 (تعدد المعاني) في المستودع التأسيسي.',
      },
      {
        publicId: 'ACL-LEX-000004',
        entryType: 'word',
        status: 'under_review',
        lemma: 'إيش',
        transliteration: 'ēš',
        displayDiacritics: false,
        pos: ['pronoun', 'other'],
        root: null,
        pattern: null,
        ipa: '/ʔeːʃ/',
        variety: 'لهجات محكية متعددة',
        forms: [
          { text: 'وش', type: 'dialectal_variant', region: 'saudi_arabia', register: 'colloquial' },
          { text: 'أيش', type: 'orthographic_variant', region: 'yemen', register: 'colloquial' },
        ],
        senses: [
          {
            label: 'أداة استفهام لهجية',
            ar: 'أداة استفهام تُستعمل للسؤال عن الشيء أو الفعل في عدد من اللهجات العربية.',
            en: 'An interrogative form used to ask about a thing or action in several Arabic dialects.',
            usageNote: 'يختلف نطاق الاستعمال والنطق بحسب المنطقة؛ يلزم توثيق ميداني أدق قبل التعميم.',
            registers: ['colloquial'],
            regions: ['yemen', 'saudi_arabia'],
            status: 'under_review',
          },
        ],
        etymology: {
          classification: 'disputed',
          certainty: 'E5',
          explanation: 'لم يُحسم أصل الصيغة في هذا المثال التأسيسي.',
          competing: [
            'فرضية التركيب من «أيّ شيء» عبر النحت الصوتي والتطور التاريخي.',
            'تنوّع النطق المحلي بين أقاليم الجزيرة العربية واليمن يحتاج مسحاً ميدانياً.',
          ],
        },
        sourcePublicIds: ['ACL-SRC-000001'],
        isDemo: false,
        note: 'مبني على مثال ACL-LEX-000004 (اللهجات) في المستودع التأسيسي.',
      },
      // Demonstration entries clearly flagged isDemo = true
      {
        publicId: 'ACL-LEX-000005',
        entryType: 'word',
        status: 'published',
        lemma: 'مُعْجَم',
        transliteration: 'muʿjam',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ع ج م',
        rootCertainty: 'E1',
        pattern: 'مُفْعَل',
        ipa: '/ˈmuʕdʒam/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'مَعاجِم', type: 'inflected', features: { number: 'plural', type: 'broken' } },
        ],
        senses: [
          {
            label: 'الكتاب الجامع للمفردات',
            ar: 'مرجع يضم مفردات لغةٍ أو حقلٍ معرفي مرتبةً وفق نظام معيّن مع بيان معانيها وخصائصها.',
            en: 'A lexicon or dictionary organizing vocabulary with definitions and linguistic metadata.',
            domains: ['language', 'publishing'],
            registers: ['standard', 'technical'],
            status: 'published',
            examples: [{ text: 'يعتمد الباحث على معجم تاريخي موثق.', translation: 'The researcher relies on a documented historical lexicon.' }],
          },
        ],
        etymology: {
          classification: 'arabic_derivation',
          certainty: 'E1',
          explanation: 'اسم مفعول من «أَعجَمَ» لإزالة العجمة والغموض عن الألفاظ والحروف.',
        },
        sourcePublicIds: ['ACL-SRC-000002', 'ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي لعرض بنية المصطلحات المعجمية.',
      },
      {
        publicId: 'ACL-LEX-000006',
        entryType: 'word',
        status: 'published',
        lemma: 'كاتِب',
        transliteration: 'kātib',
        displayDiacritics: true,
        pos: ['noun', 'adjective'],
        root: 'ك ت ب',
        rootCertainty: 'E1',
        pattern: 'فاعِل',
        ipa: '/ˈkaːtib/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'كُتّاب', type: 'inflected', features: { number: 'plural', gender: 'masculine' } },
          { text: 'كاتِبة', type: 'inflected', features: { number: 'singular', gender: 'feminine' } },
          { text: 'كَتَبة', type: 'inflected', features: { number: 'plural', register: 'classical' } },
        ],
        senses: [
          {
            label: 'المؤلِّف أو المحرِّر',
            ar: 'من يمارس الكتابة والتأليف الأدبي أو العلمي أو الصحفي.',
            en: 'An author, writer, or scribe who produces written texts.',
            domains: ['publishing', 'communication'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'نشر الكاتب مقالةً في علم اللغة.', translation: 'The writer published an article on linguistics.' }],
          },
        ],
        etymology: {
          classification: 'arabic_derivation',
          certainty: 'E1',
          explanation: 'اسم فاعل مشتق قياساً من الفعل الثلاثي كَتَبَ.',
        },
        sourcePublicIds: ['ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي لربط المشتقات بنفس الجذر.',
      },
      {
        publicId: 'ACL-LEX-000007',
        entryType: 'word',
        status: 'published',
        lemma: 'مَكْتَبَة',
        transliteration: 'maktaba',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ك ت ب',
        rootCertainty: 'E1',
        pattern: 'مَفْعَلَة',
        ipa: '/ˈmaktaba/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'مَكْتَبات', type: 'inflected', features: { number: 'plural', gender: 'feminine' } },
        ],
        senses: [
          {
            label: 'موضع حفظ الكتب',
            ar: 'مؤسسة أو موضع تُجمع فيه الكتب والمخطوطات والمصادر لإتاحتها للمطالعة والبحث.',
            en: 'A library or repository of books, manuscripts, and reference materials.',
            domains: ['education', 'publishing'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'تضم المكتبة الوطنية آلاف المخطوطات.', translation: 'The national library houses thousands of manuscripts.' }],
          },
        ],
        etymology: {
          classification: 'modern_formation',
          certainty: 'E2',
          explanation: 'اسم مكان على وزن مَفْعَلَة من الجذر ك ت ب، اتسع استعماله في العربية الحديثة.',
        },
        sourcePublicIds: ['ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي لعائلة الجذر ك ت ب.',
      },
      {
        publicId: 'ACL-LEX-000008',
        entryType: 'word',
        status: 'published',
        lemma: 'بُسْتان',
        transliteration: 'bustān',
        displayDiacritics: true,
        pos: ['noun'],
        root: null,
        pattern: null,
        ipa: '/busˈtaːn/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'بَساتين', type: 'inflected', features: { number: 'plural', type: 'broken' } },
        ],
        senses: [
          {
            label: 'الحديقة المثمرة',
            ar: 'أرض مسوّرة أو محدَّدة تُزرع فيها الأشجار المثمرة والزهور وتُسقى بانتظام.',
            en: 'An orchard or cultivated garden of fruit trees and flowers.',
            domains: ['agriculture', 'geography'],
            registers: ['standard', 'literary'],
            status: 'published',
            examples: [{ text: 'أزهر البستان في مطلع الربيع.', translation: 'The orchard blossomed in early spring.' }],
          },
        ],
        etymology: {
          classification: 'arabized',
          certainty: 'E1',
          sourceLanguage: 'الفارسية (Persian)',
          sourceForm: 'بُوستان (būstān)',
          explanation: 'لفظ معرّب قديماً لا يُجبر على جذر عربي ثلاثي تطبيقاً لمبدأ الفصل بين الدخيل والموروث.',
        },
        sourcePublicIds: ['ACL-SRC-000002'],
        isDemo: true,
        note: 'نموذج توضيحي للألفاظ المعرّبة التي لا تُجبر على جذر عربي.',
      },
      {
        publicId: 'ACL-LEX-000009',
        entryType: 'word',
        status: 'published',
        lemma: 'حاسُوب',
        transliteration: 'ḥāsūb',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ح س ب',
        rootCertainty: 'E1',
        pattern: 'فاعُول',
        ipa: '/ħaːˈsuːb/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'حَواسِيب', type: 'inflected', features: { number: 'plural', type: 'broken' } },
        ],
        senses: [
          {
            label: 'الجهاز الإلكتروني للمعالجة',
            ar: 'آلة إلكترونية مبرمجة تُستعمل لتخزين البيانات ومعالجتها وإجراء العمليات الحسابية والمنطقية.',
            en: 'A programmable electronic machine for storing and processing data.',
            domains: ['technology'],
            registers: ['standard', 'technical'],
            periods: ['contemporary'],
            status: 'published',
            examples: [{ text: 'تتيح معالجة النصوص بالحاسوب فهرسة المعاجم بسرعة.', translation: 'Text processing by computer enables rapid dictionary indexing.' }],
          },
        ],
        etymology: {
          classification: 'coined',
          certainty: 'E1',
          explanation: 'مصطلح حديث مولَّد على وزن فاعُول من الجذر العربي ح س ب مقابل (computer).',
        },
        sourcePublicIds: ['ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي للمصطلحات الحديثة المولّدة.',
      },
      {
        publicId: 'ACL-LEX-000010',
        entryType: 'word',
        status: 'published',
        lemma: 'حِكْمَة',
        transliteration: 'ḥikma',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ح ك م',
        rootCertainty: 'E1',
        pattern: 'فِعْلَة',
        ipa: '/ˈħikma/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'حِكَم', type: 'inflected', features: { number: 'plural' } },
        ],
        senses: [
          {
            label: 'الإتقان والبصيرة',
            ar: 'إدراك الأمور على وجهها الصحيح ووضع كل شيء في موضعه اللائق به.',
            en: 'Sound judgment, deep insight, and placing things in their proper measure.',
            domains: ['philosophy'],
            registers: ['standard', 'literary'],
            status: 'published',
            examples: [{ text: 'تتجلى الحكمة في التأني قبل إصدار الأحكام.', translation: 'Wisdom appears in deliberation before judgment.' }],
          },
          {
            label: 'القول المأثور الموجز',
            ar: 'عبارة موجزة بليغة تنقل تجربة إنسانية أو قاعدة سلوكية.',
            en: 'A concise aphorism or maxim conveying practical insight.',
            domains: ['language', 'philosophy'],
            registers: ['literary'],
            status: 'published',
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E1',
          explanation: 'مرتبطة بالجذر ح ك م الدال على الإحكام والمنع والعدل.',
        },
        sourcePublicIds: ['ACL-SRC-000003'],
        isDemo: true,
        note: 'نموذج توضيحي لمصطلح فلسفي متعدد الدلالات.',
      },
      {
        publicId: 'ACL-LEX-000011',
        entryType: 'word',
        status: 'draft',
        lemma: 'شَهْوَة',
        transliteration: 'šahwa',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ش ه و',
        rootCertainty: 'E2',
        pattern: 'فَعْلَة',
        ipa: '/ˈʃahwa/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'شَهَوات', type: 'inflected', features: { number: 'plural' } },
        ],
        senses: [
          {
            label: 'الميل والرغبة الشديدة',
            ar: 'نزوع نفسي قوي نحو نيل شيء مستطاب أو مرغوب فيه.',
            en: 'A strong desire or appetite for something appealing.',
            domains: ['philosophy'],
            registers: ['standard'],
            status: 'draft',
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E2',
          explanation: 'مسودة قيد استكمال الشواهد والمصادر.',
        },
        sourcePublicIds: ['ACL-SRC-000004'],
        isDemo: true,
        note: 'مسودة تجريبية لاختبار مسار التحرير والمراجعة.',
      },
      {
        publicId: 'ACL-LEX-000012',
        entryType: 'word',
        status: 'under_arbitration',
        lemma: 'قَهْوَة',
        transliteration: 'qahwa',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ق ه و',
        rootCertainty: 'E4',
        pattern: 'فَعْلَة',
        ipa: '/ˈqahwa/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'قَهاوٍ', type: 'inflected', features: { number: 'plural', note: 'اسم منقوص' } },
          { text: 'قهوه', type: 'orthographic_variant' },
        ],
        senses: [
          {
            label: 'المشروب المعروف من البن',
            ar: 'مشروب يُحضَّر من غلي أو نقع مسحوق حبوب البن المحمصة.',
            en: 'A beverage brewed from roasted and ground coffee beans.',
            domains: ['agriculture'],
            registers: ['standard'],
            periods: ['modern', 'contemporary'],
            status: 'under_review',
          },
        ],
        etymology: {
          classification: 'disputed',
          certainty: 'E4',
          explanation: 'توجد فرضيات تاريخية متعددة حول انتقال الدلالة بين المشروب القديم والبن اليمني.',
          competing: [
            'تفسير عربي تراثي يربطها بالفعل قَهِيَ عن الطعام.',
            'فرضية جغرافية تاريخية تربطها بإقليم كافا في شرق إفريقيا.',
          ],
        },
        sourcePublicIds: ['ACL-SRC-000002'],
        isDemo: true,
        note: 'مدخل في حالة تحكيم لاختبار عرض الفرضيات المتقابلة (E4).',
      },
      {
        publicId: 'ACL-LEX-000013',
        entryType: 'word',
        status: 'published',
        lemma: 'عالَم',
        transliteration: 'ʿālam',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ع ل م',
        rootCertainty: 'E2',
        pattern: 'فاعَل',
        ipa: '/ˈʕaːlam/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'عَوالِم', type: 'inflected', features: { number: 'plural' } },
          { text: 'عالَمُون', type: 'inflected', features: { number: 'plural', register: 'classical' } },
        ],
        senses: [
          {
            label: 'الكون والخَلق',
            ar: 'مجموع الكائنات والوجود المادي والمعنوي، أو نطاق واسع من الحياة والمعرفة.',
            en: 'The universe, world, or a distinct domain of existence or knowledge.',
            domains: ['philosophy', 'geography'],
            registers: ['standard'],
            status: 'published',
            examples: [{ text: 'يتطور عالم النشر الرقمي بوتيرة متسارعة.', translation: 'The world of digital publishing is evolving rapidly.' }],
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E2',
          explanation: 'مرتبطة عند اللغويين بالجذر ع ل م، مع فرضيات مقارنة في الساميات.',
        },
        sourcePublicIds: ['ACL-SRC-000003'],
        isDemo: true,
        note: 'نموذج توضيحي لعائلة الجذر ع ل م.',
      },
      {
        publicId: 'ACL-LEX-000014',
        entryType: 'word',
        status: 'published',
        lemma: 'عِلْم',
        transliteration: 'ʿilm',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ع ل م',
        rootCertainty: 'E1',
        pattern: 'فِعْل',
        ipa: '/ʕilm/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'عُلوم', type: 'inflected', features: { number: 'plural' } },
        ],
        senses: [
          {
            label: 'المعرفة المنهجية',
            ar: 'إدراك الشيء على حقيقته، ومجموع المعارف المنهجية المتراكمة القائمة على الملاحظة والدليل.',
            en: 'Systematic knowledge grounded in evidence, observation, and verified reasoning.',
            domains: ['education', 'philosophy'],
            registers: ['standard', 'technical'],
            status: 'published',
            examples: [{ text: 'يقوم علم المعجم الحديث على التوثيق والمدونات.', translation: 'Modern lexicography relies on documentation and corpora.' }],
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E1',
          explanation: 'مصدر الجذر الثلاثي ع ل م.',
        },
        sourcePublicIds: ['ACL-SRC-000003', 'ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي للمصادر المعنوية.',
      },
      {
        publicId: 'ACL-LEX-000015',
        entryType: 'word',
        status: 'published',
        lemma: 'شاعِر',
        transliteration: 'šāʿir',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ش ع ر',
        rootCertainty: 'E1',
        pattern: 'فاعِل',
        ipa: '/ˈʃaːʕir/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'شُعَراء', type: 'inflected', features: { number: 'plural', gender: 'masculine' } },
          { text: 'شاعِرة', type: 'inflected', features: { number: 'singular', gender: 'feminine' } },
        ],
        senses: [
          {
            label: 'ناظم الشعر',
            ar: 'من ينظم الكلام الموزون أو القصائد التعبيرية بوعي لغوي وفني.',
            en: 'A poet who composes verse and expressive literary language.',
            domains: ['language'],
            registers: ['standard', 'literary'],
            periods: ['pre_islamic', 'classical_era', 'modern', 'contemporary'],
            status: 'published',
          },
        ],
        etymology: {
          classification: 'inherited_arabic',
          certainty: 'E1',
          explanation: 'من الجذر ش ع ر الدال على الإدراك الدقيق والشعور.',
        },
        sourcePublicIds: ['ACL-SRC-000002'],
        isDemo: true,
        note: 'نموذج توضيحي للألفاظ الأدبية.',
      },
      {
        publicId: 'ACL-LEX-000016',
        entryType: 'word',
        status: 'published',
        lemma: 'مُحَرِّر',
        transliteration: 'muḥarrir',
        displayDiacritics: true,
        pos: ['noun'],
        root: 'ح ر ر',
        rootCertainty: 'E1',
        pattern: 'مُفَعِّل',
        ipa: '/muˈħarrir/',
        variety: 'الفصحى المعاصرة',
        forms: [
          { text: 'مُحَرِّرون', type: 'inflected', features: { number: 'plural', gender: 'masculine' } },
          { text: 'مُحَرِّرة', type: 'inflected', features: { number: 'singular', gender: 'feminine' } },
        ],
        senses: [
          {
            label: 'المشرف على تحرير النصوص والمعاجم',
            ar: 'من يتولى صياغة المواد النصية أو المعجمية ومراجعتها وتدقيقها قبل اعتمادها للنشر.',
            en: 'An editor who drafts, revises, and verifies textual or lexicographic material prior to publication.',
            domains: ['publishing', 'language'],
            registers: ['standard'],
            status: 'published',
          },
        ],
        etymology: {
          classification: 'arabic_derivation',
          certainty: 'E1',
          explanation: 'اسم فاعل من الفعل المزيد «حَرَّرَ».',
        },
        sourcePublicIds: ['ACL-SRC-000004'],
        isDemo: true,
        note: 'نموذج توضيحي.',
      },
    ];

    const entryIdMap = new Map<string, string>();
    let formCounter = 1;
    let senseCounter = 1;
    let attCounter = 1;

    for (const item of seedEntries) {
      const entryId = uid();
      entryIdMap.set(item.publicId, entryId);
      const keys = buildArabicSearchKeys(item.lemma);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO lexical_entry(
          id, public_id, entry_type, language_code, script_code, editorial_status,
          part_of_speech_json, is_demo, created_at, updated_at, created_by, updated_by,
          approved_by, version_no, extensions_json
        ) VALUES (?, ?, ?, 'ar', 'Arab', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(
        entryId,
        item.publicId,
        item.entryType,
        item.status,
        JSON.stringify(item.pos),
        item.isDemo ? 1 : 0,
        now,
        now,
        'seed-editorial',
        'seed-editorial',
        item.status === 'published' ? 'seed-council' : null,
        JSON.stringify({ seedNote: item.note })
      );

      db.prepare(
        `INSERT INTO lemma(
          entry_id, text_original, search_key, search_key_extended,
          display_diacritics, transliteration, language_code, script_code
        ) VALUES (?, ?, ?, ?, ?, ?, 'ar', 'Arab')`
      ).run(
        entryId,
        keys.original,
        keys.conservative,
        keys.extended,
        item.displayDiacritics === false ? 0 : 1,
        item.transliteration ?? null
      );

      let linkedRootId: string | null = null;
      if (item.root) {
        linkedRootId = ensureRoot(item.root);
        db.prepare(
          `INSERT INTO entry_root(entry_id, root_id, relation_type, confidence, certainty_code, editorial_note)
           VALUES (?, ?, 'root_of', ?, ?, ?)`
        ).run(
          entryId,
          linkedRootId,
          item.rootCertainty === 'E1' ? 0.98 : item.rootCertainty === 'E2' ? 0.92 : 0.6,
          item.rootCertainty ?? 'E2',
          null
        );
      }

      if (item.pattern || linkedRootId) {
        db.prepare(
          `INSERT INTO morphology_analysis(
            id, entry_id, analysis_type, root_id, root_text, pattern_text,
            features_json, clitics_json, confidence, source_note
          ) VALUES (?, ?, 'root_pattern', ?, ?, ?, '{}', '[]', ?, ?)`
        ).run(
          uid(),
          entryId,
          linkedRootId,
          item.root ?? null,
          item.pattern ?? null,
          item.rootCertainty === 'E1' ? 0.98 : 0.85,
          item.isDemo ? 'تحليل صرفي توضيحي' : 'نموذج مواصفات ACL'
        );
      }

      if (item.ipa) {
        db.prepare(
          `INSERT INTO pronunciation(id, entry_id, form_id, system, value, variety_code, confidence)
           VALUES (?, ?, NULL, 'IPA', ?, ?, 0.9)`
        ).run(uid(), entryId, item.ipa, item.variety ?? 'الفصحى المعاصرة');
      }

      for (const f of item.forms ?? []) {
        const fKeys = buildArabicSearchKeys(f.text);
        const fPubId = `ACL-FRM-${String(formCounter++).padStart(6, '0')}`;
        db.prepare(
          `INSERT INTO lexical_form(
            id, public_id, entry_id, form_text, search_key, search_key_extended,
            form_type, features_json, register_code, region_code
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          uid(),
          fPubId,
          entryId,
          fKeys.original,
          fKeys.conservative,
          fKeys.extended,
          f.type,
          JSON.stringify(f.features ?? {}),
          f.register ?? null,
          f.region ?? null
        );
      }

      const entryTagsSeen = new Set<string>();
      for (let i = 0; i < item.senses.length; i++) {
        const s = item.senses[i];
        const sId = uid();
        const sPubId = `ACL-SNS-${String(senseCounter++).padStart(6, '0')}`;
        db.prepare(
          `INSERT INTO sense(id, public_id, entry_id, sense_key, label, display_order, part_of_speech, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          sId,
          sPubId,
          entryId,
          `sense_${i + 1}`,
          s.label ?? null,
          i + 1,
          s.pos ?? item.pos[0] ?? null,
          s.status ?? (item.status === 'published' ? 'published' : 'draft')
        );

        db.prepare(
          `INSERT INTO definition(id, sense_id, language_code, audience, definition_text, usage_note, is_preferred, reviewed)
           VALUES (?, ?, 'ar', 'general', ?, ?, 1, ?)`
        ).run(sId + '-ar', sId, s.ar, s.usageNote ?? null, item.status === 'published' ? 1 : 0);

        db.prepare(
          `INSERT INTO definition(id, sense_id, language_code, audience, definition_text, usage_note, is_preferred, reviewed)
           VALUES (?, ?, 'en', 'general', ?, NULL, 1, ?)`
        ).run(sId + '-en', sId, s.en, item.status === 'published' ? 1 : 0);

        const linkTag = (vocab: string, codes?: string[]) => {
          for (const code of codes ?? []) {
            const tid = tagIdMap.get(`${vocab}:${code}`);
            if (!tid) continue;
            db.prepare('INSERT OR IGNORE INTO sense_tag(sense_id, tag_id) VALUES (?, ?)').run(sId, tid);
            if (!entryTagsSeen.has(tid)) {
              entryTagsSeen.add(tid);
              db.prepare('INSERT OR IGNORE INTO entry_tag(entry_id, tag_id) VALUES (?, ?)').run(entryId, tid);
            }
          }
        };
        linkTag('domain', s.domains);
        linkTag('register', s.registers);
        linkTag('period', s.periods);
        linkTag('region', s.regions);

        for (const ex of s.examples ?? []) {
          const exKeys = buildArabicSearchKeys(ex.text);
          const attId = uid();
          const demoSrcId = sourceIdMap.get('ACL-SRC-000004')!;
          db.prepare(
            `INSERT INTO attestation(
              id, public_id, source_id, original_text, normalized_search_text,
              locator, attestation_type, rights_note
            ) VALUES (?, ?, ?, ?, ?, 'مثال تحريري توضيحي', 'editorial_example', 'مثال محرر للتوضيح — لا يمثل شاهداً تاريخياً.')`
          ).run(
            attId,
            `ACL-ATT-${String(attCounter++).padStart(6, '0')}`,
            demoSrcId,
            ex.text,
            exKeys.conservative
          );
          db.prepare(
            'INSERT OR IGNORE INTO attestation_sense(attestation_id, sense_id) VALUES (?, ?)'
          ).run(attId, sId);
          db.prepare(
            `INSERT INTO sense_example(id, sense_id, text, translation, example_type, attestation_id)
             VALUES (?, ?, ?, ?, 'editorial', ?)`
          ).run(uid(), sId, ex.text, ex.translation ?? null, attId);
        }
      }

      const etyId = uid();
      db.prepare(
        `INSERT INTO etymology_hypothesis(
          id, entry_id, classification, explanation, source_language, source_form,
          certainty_code, competing_hypotheses_json, is_preferred
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(
        etyId,
        entryId,
        item.etymology.classification,
        item.etymology.explanation,
        item.etymology.sourceLanguage ?? null,
        item.etymology.sourceForm ?? null,
        item.etymology.certainty,
        JSON.stringify(item.etymology.competing ?? [])
      );

      for (const sPub of item.sourcePublicIds) {
        const sId = sourceIdMap.get(sPub);
        if (!sId) continue;
        db.prepare(
          `INSERT OR IGNORE INTO entry_source(entry_id, source_id, contribution_type, note)
           VALUES (?, ?, 'general_reference', ?)`
        ).run(entryId, sId, item.note);
        db.prepare(
          'INSERT OR IGNORE INTO etymology_source(hypothesis_id, source_id) VALUES (?, ?)'
        ).run(etyId, sId);
      }

      db.prepare(
        `INSERT INTO editorial_event(id, entry_id, event_type, from_status, to_status, actor_id, actor_name, note)
         VALUES (?, ?, 'created', NULL, ?, 'seed-editorial', 'نظام التهيئة المعجمية ACL', ?)`
      ).run(uid(), entryId, item.status, item.note);

      if (item.status === 'published') {
        db.prepare(
          `INSERT INTO editorial_event(id, entry_id, event_type, from_status, to_status, actor_id, actor_name, note)
           VALUES (?, ?, 'published', 'approved', 'published', 'seed-council', 'المجلس العلمي (تهيئة العرض)', 'نشر ضمن بيانات العرض التأسيسية.')`
        ).run(uid(), entryId);
      }

      db.prepare(
        `INSERT INTO revision_snapshot(id, entry_id, version_no, editorial_status, snapshot_json, actor_id, actor_name, reason)
         VALUES (?, ?, 1, ?, ?, 'seed-editorial', 'نظام التهيئة المعجمية ACL', ?)`
      ).run(
        uid(),
        entryId,
        item.status,
        JSON.stringify({ publicId: item.publicId, lemma: item.lemma, status: item.status }),
        item.note
      );
    }

    // 3. Semantic & Lexical Relations
    const rels: Array<[string, string, string, string, string]> = [
      ['ACL-LEX-000001', 'ACL-LEX-000002', 'derived_from', 'outgoing', 'الكتاب مرتبط اشتقاقياً بالفعل كتب'],
      ['ACL-LEX-000002', 'ACL-LEX-000006', 'derives', 'outgoing', 'الفعل كتب يشتق منه اسم الفاعل كاتب'],
      ['ACL-LEX-000001', 'ACL-LEX-000007', 'see_also', 'symmetric', 'ارتباط دلالي ضمن عائلة الجذر ك ت ب'],
      ['ACL-LEX-000005', 'ACL-LEX-000001', 'hyponym', 'outgoing', 'المعجم نوع متخصص من الكتب'],
      ['ACL-LEX-000014', 'ACL-LEX-000013', 'see_also', 'symmetric', 'يشتركان في الجذر ع ل م'],
      ['ACL-LEX-000010', 'ACL-LEX-000014', 'near_synonym', 'symmetric', 'تقارب دلالي بين الحكمة والعلم المعرفي'],
      ['ACL-LEX-000016', 'ACL-LEX-000005', 'collocation', 'outgoing', 'محرر المعجم'],
    ];
    for (const [srcPub, tgtPub, type, dir, note] of rels) {
      const s = entryIdMap.get(srcPub);
      const t = entryIdMap.get(tgtPub);
      if (!s || !t) continue;
      db.prepare(
        `INSERT INTO lexical_relation(id, relation_type, source_entry_id, target_entry_id, direction, confidence, note)
         VALUES (?, ?, ?, ?, ?, 0.9, ?)`
      ).run(uid(), type, s, t, dir, note);
    }

    // Sync public ID sequences
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-LEX', seedEntries.length + 1);
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-FRM', formCounter);
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-SNS', senseCounter);
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-ATT', attCounter);
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-SRC', sources.length + 1);
    db.prepare('INSERT OR REPLACE INTO id_sequence(prefix, next_val) VALUES (?, ?)').run('ACL-RT', rootCounter);

    // Populate FTS5 index
    for (const [, eid] of entryIdMap) {
      const e = db
        .prepare(
          `SELECT e.id, e.public_id, l.text_original, l.search_key, l.search_key_extended
           FROM lexical_entry e JOIN lemma l ON l.entry_id = e.id WHERE e.id = ?`
        )
        .get(eid) as {
          id: string; public_id: string; text_original: string;
          search_key: string; search_key_extended: string;
        };
      const fs = db.prepare('SELECT search_key, search_key_extended FROM lexical_form WHERE entry_id = ?').all(eid) as Array<{ search_key: string; search_key_extended: string }>;
      const rs = db.prepare('SELECT r.root_text, r.search_key FROM entry_root er JOIN root r ON r.id = er.root_id WHERE er.entry_id = ?').all(eid) as Array<{ root_text: string; search_key: string }>;
      const ds = db.prepare('SELECT d.definition_text FROM definition d JOIN sense s ON s.id = d.sense_id WHERE s.entry_id = ?').all(eid) as Array<{ definition_text: string }>;
      db.prepare(
        `INSERT INTO lexical_fts(entry_id, public_id, lemma_original, lemma_key, lemma_ext, forms_key, roots_text, definitions_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        e.id, e.public_id, e.text_original, e.search_key, e.search_key_extended,
        fs.map((x) => `${x.search_key} ${x.search_key_extended}`).join(' '),
        rs.map((x) => `${x.root_text} ${x.search_key}`).join(' '),
        ds.map((x) => x.definition_text).join(' ')
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
