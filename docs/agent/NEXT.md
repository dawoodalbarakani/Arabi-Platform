# Next Tasks

## P0 — Runtime verification (blocked on a safe checkout/runtime)
1. Locate or provision an isolated Development checkout of this repository; do not use the Production server.
2. Run Docker Compose config validation and PostgreSQL profile startup checks with disposable volumes and test-only credentials.
3. Build/start the web container with a disposable named volume; verify health and SQLite persistence across container recreation.
4. Test relative and absolute `ACL_SQLITE_PATH` behavior using disposable test databases only.
5. Keep PR #3 and PR #4 open for explicit review; do not merge automatically.

## P1 — Deployment and database
1. Link/discover the intended Vercel project, then verify Root Directory `apps/web` and tracing of root-owned schemas/migrations. Current connected team has no linked projects.
2. Review PostgreSQL migration and production connection configuration without running migrations against existing databases.
3. Verify pnpm is used in all intended workflows before removing the legacy Bun lockfile.

## P1 — Domain package extraction
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent ACL contracts to `packages/contracts`.
3. Extract Arabic normalization only after unit tests establish current behavior.
4. Keep database and auth adapters app-owned until a second consumer exists.

## P2 — Cleanup
1. Remove obsolete lint config only after confirming the active flat config.
2. Add package-level tests and CI coverage thresholds.
