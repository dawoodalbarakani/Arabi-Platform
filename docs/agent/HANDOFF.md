# Handoff

## Current workflow
- Source changes are made through GitHub repository operations and verified through GitHub Actions.
- Never use MKTerminal2 or the Development device again for this project.
- Main includes merged PRs #1, #2, #4, and #5. PR #3 was closed as superseded.
- PR #5 merged as `1672e250f638b0392a9107f0a7ef737d865bdec2`; final-head CI run #51894579487 passed every step, including Docker runtime and SQLite volume persistence.
- Post-merge main CI run #51894928848 passed.
- PR #6 (`feat/postgres-compose-readiness-audit`) CI run #51895370508 passed on the pre-refresh head; the final documentation refresh triggers another run.
- Current branch: `feat/postgres-compose-readiness-audit`.

## Current follow-up
PR #6 corrects misleading PostgreSQL production claims, renames the Compose profile from `production` to `postgresql`, adds isolated Compose PostgreSQL health/schema verification, and documents schema/auth parity blockers. It does not add or enable an application PostgreSQL driver.

## PostgreSQL parity findings
- SQLite migration: 28 tables. PostgreSQL draft: 22 tables.
- SQLite-only tables: `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, `id_sequence`.
- PostgreSQL-only table: `entry_root_source`.
- Common tables differ in columns and types: UUID vs TEXT IDs, JSONB vs JSON text, BOOLEAN vs INTEGER, TIMESTAMPTZ/DATE vs TEXT, NUMERIC vs REAL, plus table-specific fields.
- SQLite runtime adds `user_saved_entries` and `acl_rate_limit`; search uses FTS5 virtual table `lexical_fts`.
- Application auth and persistence use SQLite-specific APIs; no PostgreSQL repository/driver or active `ACL_DATABASE_URL`/`ACL_DB_DRIVER` integration exists.
- Compose PostgreSQL is a standalone schema service; web continues using SQLite.
- PR #6 CI run #51895370508 verified all application checks, Docker build, isolated PostgreSQL initialization (22 tables, migration record, no host port), and SQLite Docker runtime/persistence.

## Safety
- Do not inspect, modify, delete, move, or mount tracked SQLite/WAL/SHM files.
- Do not run migrations against production or any existing database.
- CI PostgreSQL tests use a unique Compose project, disposable named volume, isolated network, no published host port, and exact-name cleanup.
- Do not stop or modify unrelated containers/services.
- No deployment, branch-protection changes, or PostgreSQL application enablement.

## Skill workflow
The requested Wondel `recommend_skills`, `get_skill`, `load_skill`, and `get_journey` tools are not exposed by the connected MCP catalog. The available agentic engineering workflow skill was loaded and followed as an alternative; no Wondel calls are claimed.

## Resume sequence
1. Verify the final CI run after the status/handoff documentation refresh.
2. Review PR #6's final diff and mergeability.
3. Merge only after the final CI succeeds.
4. Continue with explicit schema/auth parity design and behavioral test contracts; keep PostgreSQL disabled.
