# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active review branches
- `chore/ci-and-project-status-cleanup` (PR #3): open; 3 commits ahead of `main`, 0 behind.
- `fix/docker-compose-postgres-secrets` (PR #4): open; 12 commits ahead of `main`, 0 behind.
- Both PRs remain unmerged and require explicit approval before integration.

## Completed
- Migrated the Next.js application into `apps/web` and established the pnpm workspace monorepo.
- Added workspace-aware SQLite/schema path resolution, Docker support, CI, and architecture documentation.
- Added TypeScript test execution to CI and strict frozen-lockfile validation.
- Hardened the optional PostgreSQL Compose service: no insecure password fallback, loopback-only published port, and a `pg_isready` healthcheck.
- Aligned CI with `pnpm install --frozen-lockfile`; removed generated-lockfile artifacts and the bot push job.
- Restored a clean Development checkout at `/root/work/Arabi-Platform`, branch `fix/docker-compose-postgres-secrets`, head `140bcb50e12cb4bfab6cbd52409ccc073cdd429f`.
- `pnpm install --frozen-lockfile` completed successfully on the Development host.

## Verification evidence
- PR #4 GitHub Actions run #51716571036 succeeded on head `140bcb50e12cb4bfab6cbd52409ccc073cdd429f` (dependency install, lint, typecheck, TypeScript tests, Next build, Docker image build).
- `docker compose config --quiet` and `docker compose --profile production config --quiet` passed on the Development host.
- The official `postgres:16-alpine` image rejected an empty `POSTGRES_PASSWORD` as expected.
- A disposable PostgreSQL container using a tmpfs data directory reached `healthy` with the same `pg_isready` command used by Compose. The test container auto-removed.
- Compose service startup was not verified: the configured host binding `127.0.0.1:5432` is already occupied by an existing unrelated PostgreSQL service. That service was not stopped or modified.
- A local full lint attempt did not complete under concurrent host load; the SSH connection subsequently became unavailable. Local typecheck, TypeScript tests, Docker web startup, and SQLite volume persistence remain unverified. CI results above are separate evidence and do not substitute for these runtime checks.

## Remaining / blockers
- Restore stable Development SSH connectivity; do not use the Production server.
- Run Compose PostgreSQL startup with a temporary override that avoids the occupied host port; verify the service healthcheck and clean only the exact disposable test resources.
- Build/start the web container with a disposable named volume; verify the health endpoint and SQLite persistence across container recreation.
- Test relative and absolute `ACL_SQLITE_PATH` behavior with disposable databases only.
- Review PostgreSQL migration and production connection configuration without applying migrations to existing databases.
- Verify the intended Vercel project, Root Directory (`apps/web`), and tracing of root-owned schemas/migrations; the connected Vercel team previously returned no Git-linked projects.
- Inventory domain imports and extract shared contracts only after current test coverage and dependency boundaries are verified.
- Keep `bun.lock` until pnpm usage is confirmed in all intended workflows.

## Approval boundary
Do not merge PRs, deploy, change branch protections, access Production for runtime testing, or modify tracked SQLite/WAL/SHM data without explicit approval.
