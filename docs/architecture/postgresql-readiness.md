# PostgreSQL Readiness and Schema Parity

**Status: not production-ready. SQLite is the only supported application database.**

This report is based on a read-only comparison of `database/migrations/001_sqlite_schema.sql`, `database/migrations/001_postgresql_schema.sql`, `apps/web/lib/db/sqlite.ts`, and `apps/web/lib/auth/security.ts`. The tracked SQLite database, WAL, and SHM files were not opened or modified. See the [proposed canonical database contract](database-contract.md) for field mappings, identifier/authentication semantics, search behavior, and acceptance gates.

## Runtime support

- `getDb()` directly constructs Node's `DatabaseSync` from `node:sqlite`, executes the SQLite migration, creates two additional SQLite tables, and initializes SQLite-specific search/seed behavior.
- Authentication directly queries `acl_user` and `acl_session` through SQLite and uses `BEGIN IMMEDIATE` for persistent rate limiting.
- Repository-wide code search found no application use of `ACL_DB_DRIVER` or `ACL_DATABASE_URL`; those names previously appeared only in example/configuration documentation.
- There is no PostgreSQL repository/driver wired to the Next.js handlers. The Compose PostgreSQL service is standalone and does not receive connections from `web`.
- The PostgreSQL migration is a review-only draft. A healthy PostgreSQL container proves only that the SQL initializes; it does not prove application compatibility.

## Table inventory

| Inventory | Count | Details |
|---|---:|---|
| SQLite migration tables | 28 | Includes `schema_migration` and 27 application tables |
| PostgreSQL draft tables | 22 | Includes `acl.schema_migration` |
| SQLite-only tables | 7 | `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, `id_sequence` |
| PostgreSQL-only tables | 1 | `entry_root_source` |
| SQLite runtime-only tables | 2 | `user_saved_entries`, `acl_rate_limit`, created by `getDb()` |
| SQLite search structure | 1 | `lexical_fts` FTS5 virtual table |

The two runtime-created SQLite tables and FTS5 virtual table are not included in the 28-table migration count.

## Column and type differences

The shared tables are not structurally equivalent. The static migration comparison identified these notable column differences:

| Table | PostgreSQL draft | SQLite |
|---|---|---|
| `lexical_entry` | `extensions` JSONB | `extensions_json`, `part_of_speech_json`, `is_demo`, `approved_by` |
| `lemma` | No extended search column | `search_key_extended` |
| `lexical_form` | `features` JSONB | `features_json`, `search_key_extended` |
| `root` | No public ID | `public_id` |
| `sense` | No label column | `label` |
| `morphology_analysis` | `features` / `clitics` JSONB | `features_json`, `clitics_json`, `root_text` |
| `etymology_hypothesis` | No competing hypotheses column | `competing_hypotheses_json` |
| `source` | `metadata` JSONB | `metadata_json`, `citation`, `reliability_note` |
| `tag` | No descriptions | `description_ar`, `description_en` |
| `editorial_event` | `payload` JSONB | `payload_json`, `actor_name` |

There are also cross-table storage differences that require explicit mapping and tests:

- Primary and foreign IDs are UUID in PostgreSQL but TEXT in SQLite.
- JSONB columns in PostgreSQL correspond to JSON text columns in SQLite, with different names in several tables.
- BOOLEAN in PostgreSQL corresponds to INTEGER flags in SQLite.
- TIMESTAMPTZ and DATE in PostgreSQL correspond to TEXT timestamps/dates in SQLite.
- NUMERIC confidence fields in PostgreSQL correspond to REAL in SQLite.
- PostgreSQL uses the `acl` schema; SQLite stores tables in the default database namespace.
- Uniqueness and foreign-key behavior are not identical in every table. For example, the PostgreSQL draft has table-level uniqueness constraints in `sense` and `definition` that are not declared the same way in SQLite.

## Functional parity blockers

1. **Authentication:** PostgreSQL has no equivalent for SQLite's `acl_user` and `acl_session`. Password hash storage, role constraints, session expiry/revocation, account activation, and first-admin setup need a designed mapping.
2. **Rate limiting:** SQLite persists `acl_rate_limit`; no PostgreSQL equivalent or transaction strategy exists.
3. **Saved entries:** SQLite creates `user_saved_entries`; no PostgreSQL equivalent exists.
4. **Editorial history:** `revision_snapshot` and its lifecycle are absent from PostgreSQL. `ai_suggestion` and `research_collection` are also absent.
5. **Examples and attestations:** SQLite `sense_example` is missing. Existing attestation semantics need explicit comparison with examples and source attribution.
6. **Public identifiers:** SQLite allocates IDs through `id_sequence` and stores text IDs. PostgreSQL uses UUID defaults and does not reproduce the same public-ID strategy for every entity.
7. **Arabic search:** SQLite relies on `search_key_extended` and FTS5. PostgreSQL has neither the same extended-key columns nor an equivalent configured search/indexing implementation.
8. **Repository/API layer:** SQL uses SQLite-specific `?` placeholders and Node's synchronous DatabaseSync API. There is no adapter contract or PostgreSQL query implementation.
9. **Integrity rules:** Triggers, constraints, delete behavior, uniqueness, and transaction semantics need behavioral parity tests, not only matching table names.

## Safe implementation sequence

1. Review and approve the [canonical database contract](database-contract.md), including the root-source association and ID migration policy.
2. Define field-level mappings, nullability, defaults, constraints, and delete semantics.
3. Design auth/session, rate-limit, saved-entry, revision, AI, research, and examples persistence.
4. Define Arabic normalization and search-key generation once; specify equivalent SQLite FTS5 and PostgreSQL indexes/search behavior.
5. Introduce a repository contract and preserve the current SQLite implementation as the reference behavior.
6. Implement PostgreSQL repositories and migrations only after the contract is tested.
7. Run disposable integration tests against both databases, covering CRUD, transactions, auth, permissions, editorial transitions, revisions, imports/exports, search, concurrency, and recovery.
8. Verify migration/backup/restore on synthetic fixtures. Do not migrate the tracked SQLite database or any production data as part of CI.
9. Enable PostgreSQL only after all parity gates pass and an explicit production migration plan is approved.

## Automated drift guard

Run `pnpm check:schema-parity` to parse both SQL migration files without connecting to either database. It verifies the documented table inventories, the known shared-table column-drift set, the runtime-created SQLite tables, the FTS5 virtual table, and the presence of the corresponding readiness report. CI runs this guard before the application build. When schema parity changes intentionally, update the guard and this report in the same change.

## CI scope

The Compose CI check starts PostgreSQL with a unique project name, disposable named volume/network, and no published host port. It verifies the healthcheck and the expected draft schema migration record, then removes only that project's resources. It intentionally does **not** test or claim application-level PostgreSQL support.
