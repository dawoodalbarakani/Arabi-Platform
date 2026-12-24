# ACL Domain Model (`ACL-DATA v1.0`)

## Core Entities & Relationships

All entities preserve the upstream `dawoodalbarakani/arabic-comprehensive-lexicon` specification:

- **LexicalEntry (`lexical_entry`)**: `id` (UUID), `public_id` (`ACL-LEX-000001`), `entry_type` (`word | multiword_expression | idiom | abbreviation | symbol`), `language_code`, `script_code`, `editorial_status` (11 states), `version_no`, `created_by`, `updated_by`, `extensions` (JSON).
- **Lemma (`lemma`)**: 1:1 with `lexical_entry`. Stores `text_original` (immutable diacritized form), `search_key` (conservative), `search_key_extended` (optional fuzzy), `display_diacritics`, `transliteration`.
- **LexicalForm (`lexical_form`)**: `public_id` (`ACL-FRM-000001`), `form_text`, `search_key`, `search_key_extended`, `form_type` (`inflected | derived | orthographic_variant | dialectal_variant | alternate_lemma | other`), `features` (JSON), `register_code`, `region_code`.
- **Root (`root`) & EntryRoot (`entry_root`)**: Optional independent root entity (`root_text`, `search_key`, `root_type`: `consonantal | quadriliteral | extended | other`). Entries are **never forced** to have an Arabic root (supports loanwords, particles, dialectal forms). Supports competing root analyses with `certainty_code` (`E1`–`E5`) and `confidence`.
- **Sense (`sense`)**: `public_id` (`ACL-SNS-000001`), `display_order`, `part_of_speech`, `status` (`draft | under_review | approved | published | deprecated`), `usage_note`, `sense_key`.
- **Definition (`definition`)**: Multi-lingual (`ar`, `en`, etc.) and audience-specific (`general`, `academic`, `child`, `specialist`) rows belonging to a `sense`.
- **MorphologyAnalysis (`morphology_analysis`)**: `analysis_type` (`root_pattern | inflection | derivation | segmentation | other`), optional `root_id`, `pattern_text`, `features`, `clitics`, `confidence`, `source_note`.
- **Pronunciation (`pronunciation`)**: Linked strictly to either `entry_id` XOR `form_id`. `system` (`IPA | phonetic_arabic | transliteration | audio_reference`), `value`, `variety_code`, `region_code`, `confidence`.
- **EtymologyHypothesis (`etymology_hypothesis`)**: Supports competing hypotheses per entry. `classification` (`inherited_arabic | arabic_derivation | arabized | loanword | coined | modern_formation | unknown | disputed`), `source_language`, `source_form`, `certainty_code` (`E1`–`E5`), `is_preferred`, `explanation`.
- **LexicalRelation (`lexical_relation`)**: Typed directional edges (`synonym`, `near_synonym`, `antonym`, `hypernym`, `hyponym`, `meronym`, `holonym`, `derived_from`, `derives`, `inflection_of`, `variant_of`, `loan_relation`, `see_also`, `collocation`) between entries or senses (`outgoing | incoming | symmetric`).
- **Source (`source`)**: `public_id` (`ACL-SRC-000001`), `source_type` (`book | journal | corpus | website | manuscript | recording | archive | dictionary | other`), `rights_status` (`public_domain | open_license | permission_granted | restricted | unknown`), `license_name`, bibliographic fields.
- **Attestation (`attestation`) & AttestationSense (`attestation_sense`)**: `public_id` (`ACL-ATT-000001`), `original_text`, `normalized_search_text`, `locator`, `quotation_context`, `attestation_type` (`textual | spoken | lexicographic | corpus | editorial_example`), `date_from`, `date_to`, `rights_note`.
- **Taxonomy (`tag`, `entry_tag`, `sense_tag`)**: Controlled vocabularies: `domain`, `register`, `period`, `region`, `variety`, `usage`, `grammar`.
- **Editorial Governance & History (`editorial_event`, `revision_snapshot`, `ai_suggestion`)**: Immutable workflow history, JSON snapshots of published revisions for diffing, and isolated AI draft suggestions.
- **Auth & RBAC (`acl_user`, `acl_session`)**: 10-role governance model (`super_admin`, `project_admin`, `scientific_council`, `chief_editor`, `editor`, `reviewer`, `arbitrator`, `researcher`, `data_manager`, `public_user`).

## Evidence & Certainty Classification (E1–E5)

| Code | Arabic | English | Meaning |
|---|---|---|---|
| `E1` | موثَّق | Documented | Supported by verifiable primary or authoritative sources |
| `E2` | راجح | Probable | Strong convergent scholarly evidence, minor gaps |
| `E3` | محتمل | Possible | Plausible hypothesis awaiting decisive attestation |
| `E4` | مختلف فيه | Disputed | Competing scholarly opinions documented |
| `E5` | غير محسوم | Unresolved | Insufficient evidence to establish a conclusion |
