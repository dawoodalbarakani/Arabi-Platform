# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active review branches
- `chore/ci-and-project-status-cleanup` (PR #3): open; GitHub Actions run #51688540561 passed.
- `fix/docker-compose-postgres-secrets` (PR #4): open; latest CI run #51707882301 is validating head `40a0f6ae1220073dbeb08256d20921d4c043be65`.

## Completed
- Migrated the Next.js application into `apps/web` and established the pnpm workspace monorepo.
- Added workspace-aware SQLite/schema path resolution, Docker support, CI, and architecture documentation.
- Added TypeScript test execution to CI and strict frozen-lockfile validation in PR #3.
- Hardened the optional PostgreSQL Compose service in PR #4: no insecure default password, loopback-only published port, and a `pg_isready` healthcheck.
- Aligned PR #4's CI workflow with PR #3: require `pnpm install --frozen-lockfile`; removed generated-lockfile artifact and bot push job.

## CI verification
- PR #3 run #51688540561: successful.
- PR #4 run #51689009108: successful on the earlier Compose change (included `web` and `commit-lockfile`).
- PR #4 run #51707882301: in progress on the latest CI workflow commit; must pass before treating the aligned workflow as verified.
- CI image build success is not evidence of container startup, health, or volume persistence.

## Remaining / blockers
- Run Docker Compose startup, health, and SQLite persistence tests with disposable volumes/databases only. Not yet run: the authorized Development host was reachable, but no `Arabi-Platform` checkout was found under `/root`; the Production server was not accessed.
- Verify absolute and relative `ACL_SQLITE_PATH` behavior using disposable databases only.
- Vercel account lookup returned no Git-linked projects for the connected team, so the actual project Root Directory (`apps/web`) and output tracing remain unverified.
- Review PostgreSQL migration and production connection configuration without applying migrations to existing data.
- Continue domain package extraction only after tests establish stable boundaries.
- Keep `bun.lock` until pnpm usage is verified in all intended workflows.

## Approval boundary
PRs #3 and #4 remain open. Do not merge, deploy, change branch protections, or touch tracked SQLite/WAL/SHM data without explicit approval.
