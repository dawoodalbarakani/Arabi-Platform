-- ACL-DATA v1.0 — SQLite Schema Migration (001_initial_schema)
-- Faithful relational adaptation of upstream db/postgresql/001_initial_schema.sql
-- Designed for Node 22 built-in node:sqlite (WAL + foreign keys + FTS5).

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS schema_migration (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS acl_user (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN (
    'super_admin','project_admin','scientific_council','chief_editor',
    'editor','reviewer','arbitrator','researcher','data_manager','public_user'
  )),
  organization TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS acl_session (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES acl_user(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lexical_entry (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('word','multiword_expression','idiom','abbreviation','symbol')),
  language_code TEXT NOT NULL DEFAULT 'ar',
  script_code TEXT NOT NULL DEFAULT 'Arab',
  editorial_status TEXT NOT NULL CHECK (editorial_status IN (
    'discovered','candidate','under_research','draft','under_review',
    'under_arbitration','approved','published','revised','deprecated','rejected'
  )),
  part_of_speech_json TEXT NOT NULL DEFAULT '[]',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  updated_by TEXT,
  approved_by TEXT,
  version_no INTEGER NOT NULL DEFAULT 1 CHECK (version_no > 0),
  extensions_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_entry_status ON lexical_entry(editorial_status);
CREATE INDEX IF NOT EXISTS idx_entry_updated ON lexical_entry(updated_at DESC);

CREATE TABLE IF NOT EXISTS lemma (
  entry_id TEXT PRIMARY KEY REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  text_original TEXT NOT NULL CHECK (length(text_original) > 0),
  search_key TEXT NOT NULL CHECK (length(search_key) > 0),
  search_key_extended TEXT NOT NULL CHECK (length(search_key_extended) > 0),
  display_diacritics INTEGER NOT NULL DEFAULT 1,
  transliteration TEXT,
  language_code TEXT NOT NULL DEFAULT 'ar',
  script_code TEXT NOT NULL DEFAULT 'Arab'
);

CREATE INDEX IF NOT EXISTS idx_lemma_search_key ON lemma(search_key);
CREATE INDEX IF NOT EXISTS idx_lemma_search_ext ON lemma(search_key_extended);
CREATE INDEX IF NOT EXISTS idx_lemma_original ON lemma(text_original);

CREATE TABLE IF NOT EXISTS lexical_form (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  form_text TEXT NOT NULL CHECK (length(form_text) > 0),
  search_key TEXT NOT NULL CHECK (length(search_key) > 0),
  search_key_extended TEXT NOT NULL CHECK (length(search_key_extended) > 0),
  form_type TEXT NOT NULL CHECK (form_type IN ('inflected','derived','orthographic_variant','dialectal_variant','alternate_lemma','other')),
  features_json TEXT NOT NULL DEFAULT '{}',
  register_code TEXT,
  region_code TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_form_entry ON lexical_form(entry_id);
CREATE INDEX IF NOT EXISTS idx_form_search_key ON lexical_form(search_key);
CREATE INDEX IF NOT EXISTS idx_form_search_ext ON lexical_form(search_key_extended);

CREATE TABLE IF NOT EXISTS root (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  root_text TEXT NOT NULL,
  search_key TEXT NOT NULL,
  language_code TEXT NOT NULL DEFAULT 'ar',
  root_type TEXT NOT NULL DEFAULT 'consonantal' CHECK (root_type IN ('consonantal','quadriliteral','extended','other')),
  UNIQUE(language_code, search_key)
);

CREATE TABLE IF NOT EXISTS entry_root (
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  root_id TEXT NOT NULL REFERENCES root(id) ON DELETE RESTRICT,
  relation_type TEXT NOT NULL DEFAULT 'root_of',
  confidence REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  certainty_code TEXT CHECK (certainty_code IS NULL OR certainty_code IN ('E1','E2','E3','E4','E5')),
  editorial_note TEXT,
  PRIMARY KEY(entry_id, root_id, relation_type)
);

CREATE TABLE IF NOT EXISTS sense (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  sense_key TEXT,
  label TEXT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order > 0),
  part_of_speech TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','under_review','approved','published','deprecated')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sense_entry_order ON sense(entry_id, display_order);

CREATE TABLE IF NOT EXISTS definition (
  id TEXT PRIMARY KEY,
  sense_id TEXT NOT NULL REFERENCES sense(id) ON DELETE RESTRICT,
  language_code TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'general' CHECK (audience IN ('general','academic','child','specialist')),
  definition_text TEXT NOT NULL CHECK (length(definition_text) > 0),
  usage_note TEXT,
  is_preferred INTEGER NOT NULL DEFAULT 0,
  reviewed INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_definition_sense_lang ON definition(sense_id, language_code);

CREATE TABLE IF NOT EXISTS morphology_analysis (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  analysis_type TEXT NOT NULL CHECK (analysis_type IN ('root_pattern','inflection','derivation','segmentation','other')),
  root_id TEXT REFERENCES root(id) ON DELETE RESTRICT,
  root_text TEXT,
  pattern_text TEXT,
  features_json TEXT NOT NULL DEFAULT '{}',
  clitics_json TEXT NOT NULL DEFAULT '[]',
  confidence REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  source_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_morph_entry ON morphology_analysis(entry_id);

CREATE TABLE IF NOT EXISTS pronunciation (
  id TEXT PRIMARY KEY,
  entry_id TEXT REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  form_id TEXT REFERENCES lexical_form(id) ON DELETE RESTRICT,
  system TEXT NOT NULL CHECK (system IN ('IPA','phonetic_arabic','transliteration','audio_reference')),
  value TEXT NOT NULL CHECK (length(value) > 0),
  variety_code TEXT,
  region_code TEXT,
  confidence REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  CHECK ((entry_id IS NOT NULL) + (form_id IS NOT NULL) = 1)
);

CREATE INDEX IF NOT EXISTS idx_pron_entry ON pronunciation(entry_id);

CREATE TABLE IF NOT EXISTS etymology_hypothesis (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  classification TEXT NOT NULL CHECK (classification IN (
    'inherited_arabic','arabic_derivation','arabized','loanword','coined','modern_formation','unknown','disputed'
  )),
  explanation TEXT,
  source_language TEXT,
  source_form TEXT,
  certainty_code TEXT NOT NULL CHECK (certainty_code IN ('E1','E2','E3','E4','E5')),
  competing_hypotheses_json TEXT NOT NULL DEFAULT '[]',
  is_preferred INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_etymology_entry ON etymology_hypothesis(entry_id);

CREATE TABLE IF NOT EXISTS source (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL CHECK (source_type IN ('book','journal','corpus','website','dictionary','manuscript','recording','archive','other')),
  title TEXT NOT NULL,
  creator TEXT,
  publisher TEXT,
  publication_year INTEGER,
  edition TEXT,
  identifier_type TEXT,
  identifier_value TEXT,
  url TEXT,
  access_date TEXT,
  rights_status TEXT NOT NULL DEFAULT 'unknown' CHECK (rights_status IN ('public_domain','open_license','permission_granted','restricted','unknown')),
  license_name TEXT,
  rights_note TEXT,
  citation TEXT,
  reliability_note TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_source_title ON source(title);

CREATE TABLE IF NOT EXISTS attestation (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  source_id TEXT NOT NULL REFERENCES source(id) ON DELETE RESTRICT,
  original_text TEXT NOT NULL CHECK (length(original_text) > 0),
  normalized_search_text TEXT,
  locator TEXT,
  quotation_context TEXT,
  attestation_type TEXT NOT NULL DEFAULT 'textual' CHECK (attestation_type IN ('textual','spoken','lexicographic','corpus','editorial_example')),
  date_from INTEGER,
  date_to INTEGER,
  date_note TEXT,
  rights_note TEXT,
  CHECK (date_from IS NULL OR date_to IS NULL OR date_from <= date_to)
);

CREATE INDEX IF NOT EXISTS idx_attestation_source ON attestation(source_id);

CREATE TABLE IF NOT EXISTS attestation_sense (
  attestation_id TEXT NOT NULL REFERENCES attestation(id) ON DELETE RESTRICT,
  sense_id TEXT NOT NULL REFERENCES sense(id) ON DELETE RESTRICT,
  relevance_note TEXT,
  PRIMARY KEY(attestation_id, sense_id)
);

CREATE TABLE IF NOT EXISTS sense_example (
  id TEXT PRIMARY KEY,
  sense_id TEXT NOT NULL REFERENCES sense(id) ON DELETE RESTRICT,
  text TEXT NOT NULL CHECK (length(text) > 0),
  translation TEXT,
  example_type TEXT NOT NULL CHECK (example_type IN ('editorial','attested')),
  attestation_id TEXT REFERENCES attestation(id) ON DELETE RESTRICT,
  note TEXT
);

CREATE INDEX IF NOT EXISTS idx_example_sense ON sense_example(sense_id);

CREATE TABLE IF NOT EXISTS lexical_relation (
  id TEXT PRIMARY KEY,
  relation_type TEXT NOT NULL CHECK (relation_type IN (
    'synonym','near_synonym','antonym','hypernym','hyponym','meronym','holonym',
    'derived_from','derives','inflection_of','variant_of','loan_relation','see_also','collocation'
  )),
  source_entry_id TEXT REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  source_sense_id TEXT REFERENCES sense(id) ON DELETE RESTRICT,
  target_entry_id TEXT REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  target_sense_id TEXT REFERENCES sense(id) ON DELETE RESTRICT,
  direction TEXT NOT NULL DEFAULT 'outgoing' CHECK (direction IN ('outgoing','incoming','symmetric')),
  confidence REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  note TEXT,
  CHECK ((source_entry_id IS NOT NULL) + (source_sense_id IS NOT NULL) = 1),
  CHECK ((target_entry_id IS NOT NULL) + (target_sense_id IS NOT NULL) = 1)
);

CREATE INDEX IF NOT EXISTS idx_rel_source_entry ON lexical_relation(source_entry_id);
CREATE INDEX IF NOT EXISTS idx_rel_target_entry ON lexical_relation(target_entry_id);

CREATE TABLE IF NOT EXISTS etymology_source (
  hypothesis_id TEXT NOT NULL REFERENCES etymology_hypothesis(id) ON DELETE RESTRICT,
  source_id TEXT NOT NULL REFERENCES source(id) ON DELETE RESTRICT,
  PRIMARY KEY(hypothesis_id, source_id)
);

CREATE TABLE IF NOT EXISTS entry_source (
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  source_id TEXT NOT NULL REFERENCES source(id) ON DELETE RESTRICT,
  contribution_type TEXT NOT NULL CHECK (contribution_type IN ('lemma_attestation','morphology','etymology','definition','general_reference','other')),
  note TEXT,
  PRIMARY KEY(entry_id, source_id, contribution_type)
);

CREATE TABLE IF NOT EXISTS tag (
  id TEXT PRIMARY KEY,
  vocabulary TEXT NOT NULL CHECK (vocabulary IN ('domain','register','period','region','variety','usage','grammar')),
  code TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  label_en TEXT,
  parent_id TEXT REFERENCES tag(id) ON DELETE RESTRICT,
  description_ar TEXT,
  description_en TEXT,
  UNIQUE(vocabulary, code)
);

CREATE TABLE IF NOT EXISTS entry_tag (
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  tag_id TEXT NOT NULL REFERENCES tag(id) ON DELETE RESTRICT,
  PRIMARY KEY(entry_id, tag_id)
);

CREATE TABLE IF NOT EXISTS sense_tag (
  sense_id TEXT NOT NULL REFERENCES sense(id) ON DELETE RESTRICT,
  tag_id TEXT NOT NULL REFERENCES tag(id) ON DELETE RESTRICT,
  PRIMARY KEY(sense_id, tag_id)
);

CREATE TABLE IF NOT EXISTS editorial_event (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'created','updated','status_changed','reviewed','approved','published','revised','deprecated','rejected','note_added','arbitrated'
  )),
  from_status TEXT,
  to_status TEXT,
  actor_id TEXT,
  actor_name TEXT,
  event_at TEXT NOT NULL DEFAULT (datetime('now')),
  note TEXT,
  payload_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_event_entry_time ON editorial_event(entry_id, event_at DESC);

CREATE TABLE IF NOT EXISTS revision_snapshot (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES lexical_entry(id) ON DELETE RESTRICT,
  version_no INTEGER NOT NULL,
  editorial_status TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_revision_entry ON revision_snapshot(entry_id, version_no DESC);

CREATE TABLE IF NOT EXISTS ai_suggestion (
  id TEXT PRIMARY KEY,
  entry_id TEXT REFERENCES lexical_entry(id) ON DELETE SET NULL,
  task_type TEXT NOT NULL,
  prompt_summary TEXT,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  suggestion_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','accepted_as_draft','rejected')),
  is_ai_generated INTEGER NOT NULL DEFAULT 1,
  reviewed_by TEXT,
  reviewed_at TEXT,
  execution_ms INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS research_collection (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  owner_id TEXT,
  entry_ids_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS id_sequence (
  prefix TEXT PRIMARY KEY,
  next_val INTEGER NOT NULL DEFAULT 1
);

-- FTS5 virtual table for fast Arabic full-text & prefix search
CREATE VIRTUAL TABLE IF NOT EXISTS lexical_fts USING fts5(
  entry_id UNINDEXED,
  public_id UNINDEXED,
  lemma_original,
  lemma_key,
  lemma_ext,
  forms_key,
  roots_text,
  definitions_text,
  tokenize = 'unicode61 remove_diacritics 0'
);

INSERT OR IGNORE INTO schema_migration(version, description)
VALUES ('001_initial_schema', 'Initial ACL relational SQLite schema with FTS5 search index');
