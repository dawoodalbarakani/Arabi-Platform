import type {
  CertaintyCode,
  EditorialStatus,
  EntryType,
  EtymologyClassification,
  FormType,
  RelationType,
  RightsStatus,
  SourceType,
  UserRole,
} from './types';

export const EDITORIAL_STATUS_LABELS: Record<
  EditorialStatus,
  { ar: string; en: string; order: number }
> = {
  discovered: { ar: 'رصد أولي', en: 'Discovered', order: 1 },
  candidate: { ar: 'مرشح للإدراج', en: 'Candidate', order: 2 },
  under_research: { ar: 'قيد البحث', en: 'Under Research', order: 3 },
  draft: { ar: 'مسودة', en: 'Draft', order: 4 },
  under_review: { ar: 'قيد المراجعة', en: 'Under Review', order: 5 },
  under_arbitration: { ar: 'قيد التحكيم', en: 'Under Arbitration', order: 6 },
  approved: { ar: 'معتمد', en: 'Approved', order: 7 },
  published: { ar: 'منشور', en: 'Published', order: 8 },
  revised: { ar: 'مراجَع بعد النشر', en: 'Revised', order: 9 },
  deprecated: { ar: 'متروك', en: 'Deprecated', order: 10 },
  rejected: { ar: 'مرفوض', en: 'Rejected', order: 11 },
};

export const CERTAINTY_LABELS: Record<
  CertaintyCode,
  { ar: string; en: string; descriptionAr: string; descriptionEn: string }
> = {
  E1: {
    ar: 'موثَّق',
    en: 'Documented',
    descriptionAr: 'مدعوم بشواهد ومصادر أولية أو مرجعية قابلة للتحقق.',
    descriptionEn: 'Supported by verifiable primary or authoritative sources.',
  },
  E2: {
    ar: 'راجح',
    en: 'Probable',
    descriptionAr: 'أدلة علمية متضافرة ترجّح التحليل مع فجوات توثيقية طفيفة.',
    descriptionEn: 'Strong convergent evidence with minor documentation gaps.',
  },
  E3: {
    ar: 'محتمل',
    en: 'Possible',
    descriptionAr: 'فرضية معقولة تنتظر شواهد حاسمة.',
    descriptionEn: 'Plausible hypothesis awaiting decisive attestation.',
  },
  E4: {
    ar: 'مختلف فيه',
    en: 'Disputed',
    descriptionAr: 'توجد آراء علمية متقابلة موثقة حول هذا الادعاء.',
    descriptionEn: 'Competing scholarly opinions are documented.',
  },
  E5: {
    ar: 'غير محسوم',
    en: 'Unresolved',
    descriptionAr: 'لا تكفي الأدلة المتاحة لحسم المسألة بعد.',
    descriptionEn: 'Insufficient evidence to establish a conclusion.',
  },
};

export const ETYMOLOGY_LABELS: Record<EtymologyClassification, { ar: string; en: string }> = {
  inherited_arabic: { ar: 'عربي موروث', en: 'Inherited Arabic' },
  arabic_derivation: { ar: 'اشتقاق عربي', en: 'Arabic Derivation' },
  arabized: { ar: 'معرَّب', en: 'Arabized' },
  loanword: { ar: 'دخيل', en: 'Loanword' },
  coined: { ar: 'مولَّد', en: 'Coined' },
  modern_formation: { ar: 'حديث التكوين', en: 'Modern Formation' },
  unknown: { ar: 'مجهول الأصل', en: 'Unknown' },
  disputed: { ar: 'مختلف فيه', en: 'Disputed' },
};

export const ENTRY_TYPE_LABELS: Record<EntryType, { ar: string; en: string }> = {
  word: { ar: 'كلمة مفردة', en: 'Word' },
  multiword_expression: { ar: 'تعبير مركب', en: 'Multiword Expression' },
  idiom: { ar: 'تعبير اصطلاحي', en: 'Idiom' },
  abbreviation: { ar: 'اختصار', en: 'Abbreviation' },
  symbol: { ar: 'رمز', en: 'Symbol' },
};

export const FORM_TYPE_LABELS: Record<FormType, { ar: string; en: string }> = {
  inflected: { ar: 'صيغة تصريفية', en: 'Inflected' },
  derived: { ar: 'صيغة اشتقاقية', en: 'Derived' },
  orthographic_variant: { ar: 'صورة إملائية', en: 'Orthographic Variant' },
  dialectal_variant: { ar: 'صيغة لهجية', en: 'Dialectal Variant' },
  alternate_lemma: { ar: 'مدخل بديل', en: 'Alternate Lemma' },
  other: { ar: 'أخرى', en: 'Other' },
};

export const RELATION_LABELS: Record<RelationType, { ar: string; en: string }> = {
  synonym: { ar: 'ترادف', en: 'Synonym' },
  near_synonym: { ar: 'ترادف تقريبي', en: 'Near Synonym' },
  antonym: { ar: 'تضاد', en: 'Antonym' },
  hypernym: { ar: 'أعمّ دلالياً', en: 'Hypernym' },
  hyponym: { ar: 'أخصّ دلالياً', en: 'Hyponym' },
  meronym: { ar: 'جزء من', en: 'Meronym' },
  holonym: { ar: 'كلّ يشمل', en: 'Holonym' },
  derived_from: { ar: 'مشتق من', en: 'Derived From' },
  derives: { ar: 'يشتق منه', en: 'Derives' },
  inflection_of: { ar: 'تصريف لـ', en: 'Inflection Of' },
  variant_of: { ar: 'صورة بديلة لـ', en: 'Variant Of' },
  loan_relation: { ar: 'علاقة اقتراض', en: 'Loan Relation' },
  see_also: { ar: 'انظر أيضاً', en: 'See Also' },
  collocation: { ar: 'متلازمة لفظية', en: 'Collocation' },
};

export const SOURCE_TYPE_LABELS: Record<SourceType, { ar: string; en: string }> = {
  book: { ar: 'كتاب', en: 'Book' },
  dictionary: { ar: 'معجم', en: 'Dictionary' },
  journal: { ar: 'دورية علمية', en: 'Journal' },
  corpus: { ar: 'مدونة لغوية', en: 'Corpus' },
  website: { ar: 'موقع إلكتروني', en: 'Website' },
  manuscript: { ar: 'مخطوطة', en: 'Manuscript' },
  recording: { ar: 'تسجيل صوتي', en: 'Recording' },
  archive: { ar: 'أرشيف', en: 'Archive' },
  other: { ar: 'آخر', en: 'Other' },
};

export const RIGHTS_STATUS_LABELS: Record<RightsStatus, { ar: string; en: string }> = {
  public_domain: { ar: 'ملك عام', en: 'Public Domain' },
  open_license: { ar: 'ترخيص مفتوح', en: 'Open License' },
  permission_granted: { ar: 'بإذن مسبق', en: 'Permission Granted' },
  restricted: { ar: 'مقيّد الحقوق', en: 'Restricted' },
  unknown: { ar: 'غير محدد', en: 'Unknown' },
};

export const POS_LABELS: Record<string, { ar: string; en: string }> = {
  noun: { ar: 'اسم', en: 'Noun' },
  verb: { ar: 'فعل', en: 'Verb' },
  adjective: { ar: 'صفة', en: 'Adjective' },
  adverb: { ar: 'ظرف / حال', en: 'Adverb' },
  pronoun: { ar: 'ضمير / أداة استفهام', en: 'Pronoun' },
  particle: { ar: 'حرف / أداة', en: 'Particle' },
  preposition: { ar: 'حرف جر', en: 'Preposition' },
  conjunction: { ar: 'حرف عطف', en: 'Conjunction' },
  interjection: { ar: 'اسم فعل / تعجب', en: 'Interjection' },
  numeral: { ar: 'عدد', en: 'Numeral' },
  proper_noun: { ar: 'عَلَم', en: 'Proper Noun' },
  other: { ar: 'فئة أخرى', en: 'Other' },
};

export const ROLE_LABELS: Record<UserRole, { ar: string; en: string }> = {
  super_admin: { ar: 'مدير النظام الأعلى', en: 'Super Administrator' },
  project_admin: { ar: 'مدير المشروع', en: 'Project Administrator' },
  scientific_council: { ar: 'عضو المجلس العلمي', en: 'Scientific Council Member' },
  chief_editor: { ar: 'رئيس التحرير', en: 'Chief Editor' },
  editor: { ar: 'محرر معجمي', en: 'Lexicographic Editor' },
  reviewer: { ar: 'مراجع متخصص', en: 'Specialist Reviewer' },
  arbitrator: { ar: 'محكّم علمي', en: 'Arbitrator' },
  researcher: { ar: 'باحث', en: 'Researcher' },
  data_manager: { ar: 'مدير البيانات', en: 'Data Manager' },
  public_user: { ar: 'مستخدم عام', en: 'Public User' },
};

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  super_admin: ['*'],
  project_admin: [
    'entries:read', 'entries:write', 'entries:submit', 'entries:review',
    'entries:approve', 'entries:publish', 'entries:deprecate', 'sources:write',
    'import:run', 'users:manage', 'audit:read', 'ai:assist',
  ],
  scientific_council: [
    'entries:read', 'entries:review', 'entries:arbitrate', 'entries:approve',
    'entries:publish', 'audit:read',
  ],
  chief_editor: [
    'entries:read', 'entries:write', 'entries:submit', 'entries:review',
    'entries:approve', 'entries:publish', 'entries:deprecate', 'sources:write',
    'import:run', 'audit:read', 'ai:assist',
  ],
  editor: ['entries:read', 'entries:write', 'entries:submit', 'sources:write', 'ai:assist'],
  reviewer: ['entries:read', 'entries:review', 'audit:read'],
  arbitrator: ['entries:read', 'entries:review', 'entries:arbitrate', 'entries:approve'],
  researcher: ['entries:read', 'sources:write', 'ai:assist'],
  data_manager: ['entries:read', 'entries:write', 'sources:write', 'import:run'],
  public_user: ['entries:read'],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes('*') || perms.includes(permission);
}
