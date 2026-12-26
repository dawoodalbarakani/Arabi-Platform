# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Repository state
- `main` includes security hardening, the pnpm workspace monorepo, and PostgreSQL Compose hardening.
- PR #4 (`fix/docker-compose-postgres-secrets`) merged as `6ef1b91049b184309f931d447a4bb097fd5325ae`.
- PR #3 is superseded by PR #4's equivalent CI and more complete documentation changes; it is being closed as redundant.
- PR #5 (`feat/sqlite-path-resolution-tests`) contains SQLite path unit tests and disposable Docker runtime/persistence CI. Its original head passed CI run #51893580779; branch synchronization and final CI are pending.
- All project implementation continues through GitHub and GitHub Actions only. Do not use MKTerminal2 or the Development device.

## Completed
- Migrated the Next.js application into `apps/web` and established pnpm workspace orchestration.
- Added workspace-aware SQLite/schema path resolution, Docker support, CI, and architecture documentation.
- Added TypeScript test execution to CI and enforced `pnpm install --frozen-lockfile`.
- Hardened the optional PostgreSQL Compose service: no insecure password fallback, loopback-only published port, and a `pg_isready` healthcheck.
- Extracted SQLite path resolution into `apps/web/lib/db/sqlite-path.ts` and added tests for default, relative, absolute, and empty `ACL_SQLITE_PATH` values.
- Added CI-only Docker runtime coverage using unique disposable container/volume resources. It checks `/api/v1/health`, absolute and relative SQLite paths, and persistence across container recreation.

## Verification evidence
- PR #4 CI run [#51891524101](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51891524101) passed on head `93f4baaeb873f28223a30f91ea782f4eee53aa09`.
- PR #5 CI run [#51893580779](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51893580779) passed on head `662bb11c021e747b6e8d9c4aff008627c937c482`: frozen install, lint, typecheck, TypeScript tests, Next.js build, Docker image build, and Docker runtime/SQLite persistence.
- Earlier Development-host checks passed: lint, typecheck, and 51/51 TypeScript tests. One non-blocking React Compiler/TanStack Table warning was reported at `components/research/research-portal-client.tsx:164`.
- Docker Compose configuration checks passed for default and production profiles.
- Disposable PostgreSQL checks confirmed empty-password refusal and successful `pg_isready` health.
- PostgreSQL schema parity remains incomplete: the draft migration has 22 tables versus 28 in SQLite and omits `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, and `id_sequence`. Do not enable the PostgreSQL application driver or apply the draft migration.
- Vercel Root Directory and output tracing remain unverified because the connected Vercel team previously returned no Git-linked projects.

## Remaining
- Synchronize PR #5 with the merged `main` state, resolve documentation overlap, and require a fresh green CI run on its final head.
- Review PostgreSQL/SQLite schema and authentication parity without applying migrations to existing data.
- Verify the intended Vercel project, Root Directory (`apps/web`), and tracing of root-owned schemas/migrations when the project is available.
- Inventory domain imports and extract shared contracts only after tests establish stable boundaries.
- Keep `bun.lock` until pnpm use is verified in every intended workflow.

## Safety and approval boundaries
- Never modify tracked SQLite/WAL/SHM data or production databases.
- Never stop or modify unrelated containers or services.
- Do not deploy, change branch protections, or enable PostgreSQL without explicit approval.
