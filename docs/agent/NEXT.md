# Next Tasks

## P0 — Validate the workspace repair
1. Re-run CI on PR #2.
2. Fix any remaining TypeScript or Next.js build errors.
3. Generate and commit pnpm-lock.yaml using pnpm 10.6.5.
4. Add and run the existing Node test suite with a TS-aware runner.
5. Verify that the root-linked derivation UI does not claim unattested forms or patterns.

## P1 — Runtime and deployment
1. Build and run Docker; confirm the SQLite volume survives container recreation.
2. Test Vercel with Root Directory apps/web and verify tracing of root-owned schemas/migrations.
3. Verify absolute and relative ACL_SQLITE_PATH behavior.
4. Confirm PostgreSQL migration and production connection configuration.

## P1 — Domain package extraction
1. Inventory imports for lib/arabic, lib/acl, lib/services, lib/db, and lib/auth.
2. Extract framework-independent ACL contracts to packages/contracts.
3. Extract Arabic normalization only after unit tests establish current behavior.
4. Keep database and auth adapters app-owned until a second consumer exists.

## P2 — Cleanup
1. Remove legacy Bun lockfile only after pnpm is verified.
2. Remove obsolete lint config after confirming the active flat config.
3. Add package-level tests and CI coverage thresholds.
