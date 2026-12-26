# Handoff

## Current workflow
- Source changes are made through GitHub repository operations and verified through GitHub Actions.
- Never use MKTerminal2 or the Development device again for this project.
- Main includes merged PRs #1, #2, #4, #5, and #6. PR #3 was closed as superseded.
- PR #5 merged as `1672e250f638b0392a9107f0a7ef737d865bdec2`; final-head CI run #51894579487 passed every step.
- PR #6 merged as `9bcc4fd6cab3107067a0527610d1fef780a84848`; final-head CI run #51895819591 passed every step, including PostgreSQL Compose initialization and SQLite Docker runtime/persistence.
- Post-merge main CI run #51896251217 passed.
- PR #7 (`test/schema-parity-drift-guard`) CI run #51896580646 passed on the pre-refresh head; the final status/handoff refresh triggers another run.
- Current branch: `test/schema-parity-drift-guard`.

## Current follow-up
This branch adds a dependency-free Node script, `pnpm check:schema-parity`, and runs it in CI. The guard parses only SQL migration files and runtime SQLite DDL; it does not connect to or modify a database. It asserts the documented 28/22 table inventory, seven SQLite-only tables, one PostgreSQL-only table, ten shared tables with column drift, the two runtime-only SQLite tables, and FTS5. It also checks the readiness report mentions the known drift.

## PostgreSQL parity findings
- SQLite migration: 28 tables. PostgreSQL draft: 22 tables.
- SQLite-only tables: `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, `id_sequence`.
- PostgreSQL-only table: `entry_root_source`.
- Ten shared tables differ in columns; common columns also differ in types: UUID vs TEXT IDs, JSONB vs JSON text, BOOLEAN vs INTEGER, TIMESTAMPTZ/DATE vs TEXT, NUMERIC vs REAL.
- SQLite runtime adds `user_saved_entries` and `acl_rate_limit`; search uses FTS5 virtual table `lexical_fts`.
- Application auth and persistence use SQLite-specific APIs; no PostgreSQL repository/driver or active `ACL_DATABASE_URL`/`ACL_DB_DRIVER` integration exists.
- Compose PostgreSQL is a standalone schema service; web continues using SQLite.

## Safety
- Do not inspect, modify, delete, move, or mount tracked SQLite/WAL/SHM files.
- Do not run migrations against production or any existing database.
- CI PostgreSQL tests use a unique Compose project, disposable named volume, isolated network, no published host port, and exact-name cleanup.
- Do not stop or modify unrelated containers/services.
- No deployment, branch-protection changes, or PostgreSQL application enablement.

## Skill workflow
The requested Wondel `recommend_skills`, `get_skill`, `load_skill`, and `get_journey` tools are not exposed by the connected MCP catalog. The available agentic engineering workflow skill was loaded and followed as an alternative; no Wondel calls are claimed.

## Resume sequence
1. Verify final CI after the status/handoff documentation refresh.
2. Merge PR #7 only after final CI succeeds.
3. Continue canonical data model and schema/auth parity design; keep PostgreSQL disabled.
