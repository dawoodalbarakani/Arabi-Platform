# Architectural Decision Records (ADRs)

## ADR-001: Preserve Upstream ACL v1.0 Schema as Primary Contract
- **Decision**: Copy `schemas/acl-entry.schema.json` and `db/postgresql/001_initial_schema.sql` directly from `dawoodalbarakani/arabic-comprehensive-lexicon` without simplifying fields.
- **Rationale**: Ensures scientific fidelity, backward compatibility, and Ajv-verified import/export interoperability.

## ADR-002: Next.js API Route Handlers (`/api/v1/*`) + `node:sqlite` Runtime Adapter
- **Context**: The prompt specifies FastAPI as a default standalone backend while permitting one backend framework per deployment. Inside the Next.js container runtime (port 3000, Node 22), running Next.js App Router API Route Handlers with built-in `node:sqlite` (FTS5 enabled) provides zero-friction full-stack persistence without needing a separate Python daemon.
- **Decision**: Implement all `/api/v1/*` endpoints as modular Next.js Route Handlers calling decoupled domain services (`lib/services/*`) and repositories (`lib/db/*`). Include the PostgreSQL production schema (`database/migrations/001_postgresql_schema.sql`) and Docker Compose configuration for PostgreSQL deployments.
- **Deviation Note**: Documented deviation from FastAPI default runtime; API URL paths, JSON payloads, validation rules, and DB schemas remain framework-independent so a FastAPI/Go adapter can drop in behind the same contract.

## ADR-003: Three-Tier Arabic Text Storage & Normalization
- **Decision**: Every indexed Arabic string maintains (1) `text_original` (untouched diacritics, hamza, tatweel, ta marbuta), (2) `search_key` (conservative: strips harakat + tatweel only), and (3) `search_key_extended` (optional fuzzy: unifies Alef/Ya/Hamza/Ta Marbuta).
- **Rationale**: Prevents destructive conflation of distinct lexical entries while offering fast exact, prefix, diacritic-insensitive, and variant retrieval via SQLite FTS5.

## ADR-004: Strict Editorial Governance Invariants
- **Decision**: (1) Entries cannot transition to `published` without at least one `sense`. (2) Creators/editors cannot independently approve their own entry (enforced server-side unless explicitly overridden in dual-review audit with a separate arbitrator). (3) Published entries cannot be hard-deleted; deletion transitions them to `deprecated` while preserving immutable `revision_snapshot` records.

## ADR-005: Demonstration Seed Labeling & AI Guardrails
- **Decision**: Initial seed entries include the 4 authentic structural examples from the upstream ACL repository (`كِتاب`, `كَتَبَ`, `عَيْن`, `إيش`) plus clearly labeled illustrative demonstration entries (`is_demo: true`) so the UI is rich on first boot without presenting fabricated historical quotations as verified fact. AI suggestions use server-side `@google/genai` (`gemini-helium`), require explicit human review, and are stored separately in `ai_suggestion` as `draft`.

## ADR-006: `source_type` Alignment (`dictionary`)
- **Note**: Upstream `schemas/acl-entry.schema.json` allows `dictionary` in `sourceType`, while upstream `001_initial_schema.sql` omits `dictionary` from the CHECK constraint. Our SQLite schema includes `dictionary` to preserve full JSON Schema compatibility; documented for future upstream SQL alignment.
