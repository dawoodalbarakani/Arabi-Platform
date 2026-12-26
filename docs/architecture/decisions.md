# Architectural Decision Records (ADRs)

## ADR-001: Preserve Upstream ACL v1.0 Schema as Primary Contract
- **Decision**: Copy `schemas/acl-entry.schema.json` and the upstream ACL data model as the interoperability contract; storage-specific migrations must preserve its semantics.
- **Rationale**: Ensures scientific fidelity, backward compatibility, and Ajv-verified import/export interoperability.

## ADR-002: Next.js API Route Handlers + SQLite Runtime Adapter
- **Context**: Inside the Next.js container runtime (Node 22), Next.js App Router API Route Handlers with built-in `node:sqlite` and FTS5 provide the current persistence implementation.
- **Decision**: All `/api/v1/*` endpoints use the SQLite implementation in `apps/web/lib/db/sqlite.ts`. SQLite is the only supported application database adapter today. The PostgreSQL migration and Compose service are isolated review/test assets, not a production database implementation.
- **Consequence**: `ACL_DB_DRIVER` and `ACL_DATABASE_URL` are not supported runtime settings. Do not configure them or claim PostgreSQL support until a repository/driver, schema parity, authentication parity, and integration tests are implemented.
- **Deviation Note**: The API contract is intended to remain storage-independent, but the current persistence and authentication code has SQLite-specific dependencies. Storage independence is a target, not a verified current property.

## ADR-003: Three-Tier Arabic Text Storage & Normalization
- **Decision**: Every indexed Arabic string maintains (1) `text_original` (untouched diacritics, hamza, tatweel, ta marbuta), (2) `search_key` (conservative: strips harakat + tatweel only), and (3) `search_key_extended` (optional fuzzy: unifies Alef/Ya/Hamza/Ta Marbuta).
- **Rationale**: Prevents destructive conflation of distinct lexical entries while offering fast exact, prefix, diacritic-insensitive, and variant retrieval via SQLite FTS5.

## ADR-004: Strict Editorial Governance Invariants
- **Decision**: (1) Entries cannot transition to `published` without at least one `sense`. (2) Creators/editors cannot independently approve their own entry (enforced server-side unless explicitly overridden in dual-review audit with a separate arbitrator). (3) Published entries cannot be hard-deleted; deletion transitions them to `deprecated` while preserving immutable `revision_snapshot` records.

## ADR-005: Demonstration Seed Labeling & AI Guardrails
- **Decision**: Initial seed entries include the 4 authentic structural examples from the upstream ACL repository (`كِتاب`, `كَتَبَ`, `عَيْن`, `إيش`) plus clearly labeled illustrative demonstration entries (`is_demo: true`) so the UI is rich on first boot without presenting fabricated historical quotations as verified fact. AI suggestions use server-side `@google/genai` (`gemini-helium`), require explicit human review, and are stored separately in `ai_suggestion` as `draft`.

## ADR-006: `source_type` Alignment (`dictionary`)
- **Note**: Upstream `schemas/acl-entry.schema.json` allows `dictionary` in `sourceType`, while upstream SQL omits `dictionary` from the CHECK constraint. Our SQLite schema includes `dictionary` to preserve full JSON Schema compatibility; PostgreSQL alignment remains pending.

## ADR-007: Canonical Cross-Database Contract Before PostgreSQL Adapter
- **Decision**: The proposed semantics and mappings in [database-contract.md](database-contract.md) must be reviewed before a PostgreSQL repository/driver is implemented. SQLite remains the behavioral reference; PostgreSQL is a target adapter only.
- **Consequence**: No schema migration, driver enablement, or data cutover is implied by the document. Resolve the internal-ID compatibility policy, public-ID sequence semantics, root-source provenance, authentication/session, rate limiting, and Arabic search before implementation.
