export type EntryType =
  | 'word'
  | 'multiword_expression'
  | 'idiom'
  | 'abbreviation'
  | 'symbol';

export type EditorialStatus =
  | 'discovered'
  | 'candidate'
  | 'under_research'
  | 'draft'
  | 'under_review'
  | 'under_arbitration'
  | 'approved'
  | 'published'
  | 'revised'
  | 'deprecated'
  | 'rejected';

export type SenseStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'published'
  | 'deprecated';

export type FormType =
  | 'inflected'
  | 'derived'
  | 'orthographic_variant'
  | 'dialectal_variant'
  | 'alternate_lemma'
  | 'other';

export type MorphologyType =
  | 'root_pattern'
  | 'inflection'
  | 'derivation'
  | 'segmentation'
  | 'other';

export type PronunciationSystem =
  | 'IPA'
  | 'phonetic_arabic'
  | 'transliteration'
  | 'audio_reference';

export type EtymologyClassification =
  | 'inherited_arabic'
  | 'arabic_derivation'
  | 'arabized'
  | 'loanword'
  | 'coined'
  | 'modern_formation'
  | 'unknown'
  | 'disputed';

export type CertaintyCode = 'E1' | 'E2' | 'E3' | 'E4' | 'E5';

export type RelationType =
  | 'synonym'
  | 'near_synonym'
  | 'antonym'
  | 'hypernym'
  | 'hyponym'
  | 'meronym'
  | 'holonym'
  | 'derived_from'
  | 'derives'
  | 'inflection_of'
  | 'variant_of'
  | 'loan_relation'
  | 'see_also'
  | 'collocation';

export type RelationDirection = 'outgoing' | 'incoming' | 'symmetric';

export type SourceType =
  | 'book'
  | 'journal'
  | 'corpus'
  | 'website'
  | 'dictionary'
  | 'manuscript'
  | 'recording'
  | 'archive'
  | 'other';

export type RightsStatus =
  | 'public_domain'
  | 'open_license'
  | 'permission_granted'
  | 'restricted'
  | 'unknown';

export type AttestationType =
  | 'textual'
  | 'spoken'
  | 'lexicographic'
  | 'corpus'
  | 'editorial_example';

export type TagVocabulary =
  | 'domain'
  | 'register'
  | 'period'
  | 'region'
  | 'variety'
  | 'usage'
  | 'grammar';

export type DefinitionAudience = 'general' | 'academic' | 'child' | 'specialist';

export type UserRole =
  | 'super_admin'
  | 'project_admin'
  | 'scientific_council'
  | 'chief_editor'
  | 'editor'
  | 'reviewer'
  | 'arbitrator'
  | 'researcher'
  | 'data_manager'
  | 'public_user';

export interface LexicalFormDTO {
  id: string;
  publicId: string;
  formText: string;
  searchKey: string;
  searchKeyExtended: string;
  formType: FormType;
  features: Record<string, string | number | boolean | null>;
  registerCode: string | null;
  regionCode: string | null;
}

export interface DefinitionDTO {
  id: string;
  languageCode: string;
  audience: DefinitionAudience;
  definitionText: string;
  usageNote: string | null;
  isPreferred: boolean;
  reviewed: boolean;
}

export interface SenseExampleDTO {
  id: string;
  text: string;
  translation: string | null;
  exampleType: 'editorial' | 'attested';
  attestationId: string | null;
  note: string | null;
}

export interface TagDTO {
  id: string;
  vocabulary: TagVocabulary;
  code: string;
  labelAr: string;
  labelEn: string | null;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
}

export interface AttestationDTO {
  id: string;
  publicId: string;
  sourceId: string;
  sourcePublicId?: string;
  sourceTitle?: string;
  sourceCreator?: string | null;
  originalText: string;
  locator: string | null;
  quotationContext: string | null;
  attestationType: AttestationType;
  dateFrom: number | null;
  dateTo: number | null;
  dateNote: string | null;
  rightsNote: string | null;
}

export interface SenseDTO {
  id: string;
  publicId: string;
  senseKey: string | null;
  label: string | null;
  displayOrder: number;
  partOfSpeech: string | null;
  status: SenseStatus;
  definitions: DefinitionDTO[];
  examples: SenseExampleDTO[];
  attestations: AttestationDTO[];
  tags: TagDTO[];
}

export interface MorphologyDTO {
  id: string;
  analysisType: MorphologyType;
  rootId: string | null;
  rootText: string | null;
  patternText: string | null;
  features: Record<string, string | number | boolean | null>;
  clitics: string[];
  confidence: number | null;
  sourceNote: string | null;
}

export interface PronunciationDTO {
  id: string;
  formId: string | null;
  system: PronunciationSystem;
  value: string;
  varietyCode: string | null;
  regionCode: string | null;
  confidence: number | null;
}

export interface EtymologyDTO {
  id: string;
  classification: EtymologyClassification;
  explanation: string | null;
  sourceLanguage: string | null;
  sourceForm: string | null;
  certaintyCode: CertaintyCode;
  competingHypotheses: string[];
  isPreferred: boolean;
  sourceIds: string[];
}

export interface RelationDTO {
  id: string;
  relationType: RelationType;
  direction: RelationDirection;
  sourceEntryId: string | null;
  sourceEntryPublicId?: string | null;
  sourceLemma?: string | null;
  targetEntryId: string | null;
  targetEntryPublicId?: string | null;
  targetLemma?: string | null;
  confidence: number | null;
  note: string | null;
}

export interface SourceDTO {
  id: string;
  publicId: string;
  sourceType: SourceType;
  title: string;
  creator: string | null;
  publisher: string | null;
  publicationYear: number | null;
  edition: string | null;
  identifierType: string | null;
  identifierValue: string | null;
  url: string | null;
  rightsStatus: RightsStatus;
  licenseName: string | null;
  rightsNote: string | null;
  citation: string | null;
  reliabilityNote: string | null;
}

export interface EditorialEventDTO {
  id: string;
  entryId: string;
  entryPublicId?: string;
  entryLemma?: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorId: string | null;
  actorName: string | null;
  eventAt: string;
  note: string | null;
}

export interface RootLinkDTO {
  rootId: string;
  publicId: string;
  rootText: string;
  searchKey: string;
  rootType: 'consonantal' | 'quadriliteral' | 'extended' | 'other';
  relationType: string;
  confidence: number | null;
  certaintyCode: CertaintyCode | null;
  editorialNote: string | null;
}

export interface EntrySummaryDTO {
  id: string;
  publicId: string;
  entryType: EntryType;
  lemmaText: string;
  searchKey: string;
  partOfSpeech: string[];
  roots: string[];
  primaryPattern: string | null;
  primaryDefinitionAr: string | null;
  primaryDefinitionEn: string | null;
  editorialStatus: EditorialStatus;
  certaintyCode: CertaintyCode | null;
  domains: string[];
  regions: string[];
  registers: string[];
  senseCount: number;
  formCount: number;
  attestationCount: number;
  versionNo: number;
  isDemo: boolean;
  updatedAt: string;
  matchMode?: string;
  qaScore?: number;
  qaTier?: 'incomplete' | 'review_ready' | 'publication_grade';
  relationCount?: number;
}

export interface EntryDetailDTO {
  id: string;
  publicId: string;
  entryType: EntryType;
  languageCode: string;
  scriptCode: string;
  editorialStatus: EditorialStatus;
  partOfSpeech: string[];
  isDemo: boolean;
  versionNo: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
  approvedBy: string | null;
  extensions: Record<string, unknown>;
  lemma: {
    textOriginal: string;
    searchKey: string;
    searchKeyExtended: string;
    displayDiacritics: boolean;
    transliteration: string | null;
  };
  roots: RootLinkDTO[];
  forms: LexicalFormDTO[];
  senses: SenseDTO[];
  morphology: MorphologyDTO[];
  pronunciations: PronunciationDTO[];
  etymologies: EtymologyDTO[];
  relations: RelationDTO[];
  sources: Array<SourceDTO & { contributionType: string; note: string | null }>;
  tags: TagDTO[];
  events: EditorialEventDTO[];
  revisions: Array<{
    id: string;
    versionNo: number;
    editorialStatus: string;
    actorName: string | null;
    reason: string | null;
    createdAt: string;
    snapshot: Record<string, unknown>;
  }>;
}

/**
 * Upstream ACL-ENTRY v1.0 JSON representation (compatible with schemas/acl-entry.schema.json)
 */
export interface ACLEntryJSONv1 {
  id: string;
  schemaVersion: '1.0';
  entryType: EntryType;
  lemma: {
    text: string;
    normalizedSearchKey: string;
    language: 'ar';
    script: 'Arab';
    displayDiacritics?: boolean;
    transliteration?: string;
  };
  forms?: Array<{
    id: string;
    text: string;
    formType: FormType;
    features?: Record<string, string | number | boolean | null>;
    register?: string[];
    region?: string[];
    sourceIds?: string[];
  }>;
  partOfSpeech?: string[];
  morphology?: Array<{
    analysisType: MorphologyType;
    root?: string | null;
    pattern?: string | null;
    features?: Record<string, string | number | boolean | null>;
    clitics?: string[];
    confidence?: number;
    sourceIds?: string[];
  }>;
  pronunciations?: Array<{
    system: PronunciationSystem;
    value: string;
    variety?: string;
    region?: string;
    sourceIds?: string[];
    confidence?: number;
  }>;
  senses: Array<{
    id: string;
    label?: string;
    definition: { ar?: string; en?: string };
    usageNote?: { ar?: string; en?: string };
    partOfSpeech?: string;
    domains?: string[];
    registers?: string[];
    periods?: string[];
    regions?: string[];
    examples?: Array<{
      text: string;
      translation?: string;
      exampleType: 'editorial' | 'attested';
      attestationId?: string;
      note?: string;
    }>;
    attestationIds?: string[];
    status: SenseStatus;
  }>;
  etymologies?: Array<{
    classification: EtymologyClassification;
    explanation?: string;
    sourceLanguage?: string;
    sourceForm?: string;
    certainty: CertaintyCode;
    sourceIds?: string[];
    competingHypotheses?: string[];
  }>;
  relations?: Array<{
    type: RelationType;
    targetType: 'entry' | 'sense';
    targetId: string;
    direction?: RelationDirection;
    note?: string;
    sourceIds?: string[];
    confidence?: number;
  }>;
  editorial: {
    status: EditorialStatus;
    createdBy?: string;
    reviewedBy?: string[];
    approvedBy?: string;
    history: Array<{
      status: string;
      at: string;
      actor?: string;
      reason?: string;
    }>;
  };
  metadata: {
    createdAt: string;
    updatedAt: string;
    sourceIds?: string[];
    language: 'ar';
    notes?: string;
    revision?: number;
  };
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  organization: string | null;
}
