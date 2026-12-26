# Agent Status

## Repository state
- Main contains merged PRs #1, #2, #4, #5, #6, #7, #8, and #9.
- PR #3 was closed as superseded by PR #4.
- PR #4 merged PostgreSQL Compose hardening.
- PR #5 merged SQLite path tests and Docker runtime/persistence CI.
- PR #6 merged PostgreSQL readiness documentation and isolated Compose integration test.
- PR #7 merged the schema drift guard.
- PRs #8 and #9 finalized project documentation and handoff.
- PR #5 CI [#51894579487](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51894579487), PR #6 CI [#51895819591](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51895819591), post-PR #6 main CI [#51896251217](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51896251217), PR #7 CI [#51897009781](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51897009781), PR #8 CI [#51897431098](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51897431098), and PR #9 CI [#51897922590](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51897922590) all passed.
- Current follow-up branch: `docs/canonical-database-contract`; review and CI are pending.
- All project work remains GitHub/GitHub Actions only. Never use MKTerminal2 or the Development device.

## Verified implementation
- pnpm workspace monorepo and strict frozen-lockfile CI.
- SQLite path resolution and tests for default, relative, absolute, and empty configuration.
- Docker web runtime health checks and SQLite persistence across container recreation using unique disposable resources.
- PostgreSQL Compose service has no insecure password fallback, binds only to loopback, and includes a `pg_isready` healthcheck.
- CI validates isolated PostgreSQL Compose initialization, the draft schema migration record and 22-table inventory, then Docker web runtime and SQLite persistence.
- `pnpm check:schema-parity` statically validates the 28/22 migration table inventory, known table/column drift, runtime-only SQLite tables, FTS5 declaration, and readiness report.

## PostgreSQL readiness — blocked
- SQLite migration contains 28 tables; PostgreSQL draft contains 22.
- SQLite-only tables: `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, `id_sequence`.
- PostgreSQL-only table: `entry_root_source`.
- Ten shared tables have column drift; common columns also have type differences including UUID vs TEXT, JSONB vs JSON text, BOOLEAN vs INTEGER, TIMESTAMPTZ/DATE vs TEXT, and NUMERIC vs REAL.
- SQLite also creates runtime-only `user_saved_entries` and `acl_rate_limit`, plus FTS5 virtual table `lexical_fts`.
- Authentication and rate limiting are SQLite-specific. `getDb()` directly creates `node:sqlite` DatabaseSync; `ACL_DB_DRIVER` and `ACL_DATABASE_URL` are not consumed by application code.
- PostgreSQL Compose starts a standalone schema service only; it does not connect the web container.
- The proposed [canonical database contract](../architecture/database-contract.md) now defines scalar, ID, JSON, auth, editorial, search, and transaction semantics for review.
- Do not enable PostgreSQL, apply the draft migration to existing data, or describe it as production-ready.

## Remaining
- Review and approve the canonical database contract, especially internal-ID compatibility and root-source provenance.
- Implement missing PostgreSQL persistence only after the contract and test strategy are approved.
- Verify Vercel Root Directory `apps/web` and output tracing when the connected project is available.
- Continue domain-boundary inventory before extracting shared packages.

## Safety
- Never modify tracked SQLite/WAL/SHM data or production databases.
- Never stop or modify unrelated containers or services.
- No deployment, branch-protection changes, or production database migration.
- Wondel skill tools are not exposed in this session; the available agentic engineering workflow skill was used instead. No Wondel calls are claimed.
