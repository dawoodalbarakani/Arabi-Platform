# Next Tasks

## P0 — Complete pnpm migration
1. Run `corepack enable && pnpm install` at repository root.
2. Commit the generated `pnpm-lock.yaml`.
3. Run `pnpm lint`, `pnpm typecheck`, and `pnpm build`.
4. Run focused tests and fix test path assumptions after the move.
5. Build Docker and verify the persistent SQLite volume survives container recreation.

## P1 — Deployment verification
1. Test Vercel with Root Directory `apps/web` and verify tracing of root-owned schemas/migrations.
2. Verify absolute and relative `ACL_SQLITE_PATH` behavior.
3. Confirm PostgreSQL production configuration and migration path.

## P1 — Domain package extraction
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent ACL contracts to `packages/contracts`.
3. Extract Arabic normalization only after unit tests establish current behavior.
4. Keep database and auth adapters application-owned until a second consumer exists.

## P2 — Cleanup
1. Remove legacy Bun lockfile after pnpm is verified.
2. Remove obsolete duplicate lint config after verifying the active flat config.
3. Add package-level tests and CI coverage thresholds.
