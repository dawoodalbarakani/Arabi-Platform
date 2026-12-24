# Next Tasks

## P0 — Runtime and regression verification
1. Build and run Docker with a disposable named volume; verify startup and persistence across container recreation.
2. Exercise relative and absolute `ACL_SQLITE_PATH` using disposable test databases only.
3. Expand coverage for security boundaries and SQLite path handling without changing public ACL/API contracts.

## P1 — Deployment and database
1. Verify Vercel Root Directory `apps/web` and output tracing of root-owned schemas and migrations in the actual deployment project.
2. Confirm PostgreSQL migration and production connection configuration.
3. Review Docker Compose production secrets and health/readiness behavior; never ship default credentials.

## P1 — Domain package extraction
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent ACL contracts to `packages/contracts`.
3. Extract Arabic normalization only after unit tests establish current behavior.
4. Keep database and auth adapters app-owned until a second consumer exists.

## P2 — Cleanup
1. Remove legacy Bun lockfile only after pnpm is verified in all intended workflows.
2. Remove obsolete lint config after confirming the active flat config.
3. Add package-level tests and CI coverage thresholds.
