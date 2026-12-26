# Next Tasks

## P0 — Runtime verification
1. Restore stable SSH connectivity to the authorized Development host; never use Production for these tests.
2. Run PostgreSQL Compose startup using a temporary override that avoids the already-occupied host port 5432; verify the configured healthcheck.
3. Retry the web container build/start with a unique disposable named volume; query `/api/v1/health` and verify SQLite persistence across container recreation. Previous local build was stopped during fresh dependency download (329/1,072 packages); no web container started.
4. Test relative and absolute `ACL_SQLITE_PATH` behavior with disposable databases only.
5. Local lint and typecheck both pass; 51/51 TypeScript tests pass. Resolve the single non-blocking React Compiler/TanStack Table lint warning. CI run #51890692521 also passed all jobs on head `a5b63eb`.

## P1 — Architecture and database
1. Review `database/migrations/001_postgresql_schema.sql` and the app's PostgreSQL configuration without applying migrations to any existing database.
2. Inventory imports and dependency direction for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
3. Identify stable, framework-independent ACL contracts; extract only after tests establish public behavior. Keep database and auth adapters app-owned until a second consumer exists.
4. Verify pnpm is used in all intended workflows before removing the legacy Bun lockfile.

## P1 — Deployment
1. Discover the intended Vercel project and verify Root Directory `apps/web`.
2. Verify output tracing includes root-owned `schemas` and `database` files.
3. Do not deploy or change production configuration without explicit approval.

## P2 — Quality and cleanup
1. Review the active ESLint flat config before removing obsolete lint configuration.
2. Review RTL/LTR behavior, keyboard accessibility, responsive navigation, and loading/empty/error states in the existing UI before proposing visual changes.
3. Add targeted tests for SQLite path resolution and runtime persistence after inspecting the current test harness.
4. Consider package-level test coverage thresholds only after measuring the current baseline.

## PR review
- PR #3 and PR #4 remain open; do not merge without explicit approval.
- Re-check CI on each new PR head and report the exact commit SHA.
