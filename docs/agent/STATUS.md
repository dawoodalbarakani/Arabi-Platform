# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Repository state
- `main` includes the security hardening and pnpm workspace monorepo foundations.
- PR #3 (`chore/ci-and-project-status-cleanup`) is open.
- PR #4 (`fix/docker-compose-postgres-secrets`) is open; its latest verified CI run is #51891524101 on head `93f4baa`.
- Current implementation branch: `feat/sqlite-path-resolution-tests`.

## Completed
- Moved the Next.js application into `apps/web` and established pnpm workspace orchestration.
- Added TypeScript test execution to CI and strict frozen-lockfile validation.
- Hardened optional PostgreSQL Compose defaults: no known password fallback, loopback-only published port, and readiness healthcheck.
- Extracted SQLite path resolution into `apps/web/lib/db/sqlite-path.ts` so it can be tested independently of database initialization.
- Added tests for default, relative, absolute, and empty `ACL_SQLITE_PATH` values.

## Verification
- Existing PR #4 CI run #51891524101 passed on `93f4baaeb873f28223a30f91ea782f4eee53aa09`.
- Earlier Development-host checks passed: `pnpm lint`, `pnpm typecheck`, and 51/51 existing TypeScript tests. Lint reported one non-blocking React Compiler/TanStack Table warning.
- Docker Compose configuration checks passed for default and production profiles.
- Disposable PostgreSQL checks confirmed empty-password refusal and successful `pg_isready` health.
- The newly added SQLite path tests have not yet run in CI; this branch's Actions result is the acceptance gate.
- Docker web runtime, `/api/v1/health`, and SQLite persistence across container recreation remain unverified.
- PostgreSQL migration parity remains incomplete; do not enable the PostgreSQL application driver or apply the draft migration until schema and authentication parity are designed and tested.

## Development-device cleanup
- Removed the exact checkout `/root/work/Arabi-Platform` after confirming it was clean.
- Removed only the empty disposable volume `arabi-prcheck-web-20261226_acl_data` and network `arabi-prcheck-web-20261226_default`.
- No containers, unrelated volumes, services, or tracked databases were removed.
- Project work is GitHub-only from this point forward; do not use MKTerminal2.

## Remaining
- Add GitHub Actions runtime coverage for a disposable web container and SQLite volume persistence.
- Verify absolute and relative SQLite paths under the Docker runtime.
- Reconcile PostgreSQL schema and auth parity before enabling PostgreSQL.
- Verify Vercel Root Directory `apps/web` and output tracing when the intended project is available.
- Inventory domain imports before extracting shared packages.
- Keep `bun.lock` until pnpm usage is verified in all intended workflows.

## Approval boundary
Do not merge PRs, deploy, change branch protections, or modify tracked SQLite/WAL/SHM data without explicit approval.
