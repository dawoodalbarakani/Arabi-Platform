# Next Tasks

## P0 — SQLite and container verification
1. Confirm the new SQLite path resolver tests pass in GitHub Actions on `feat/sqlite-path-resolution-tests`.
2. Add CI-only Docker runtime coverage using a uniquely named disposable volume: start the web container, wait for `/api/v1/health`, recreate it, and verify the database file persists.
3. Test relative and absolute `ACL_SQLITE_PATH` values with disposable paths only.
4. Keep runtime checks isolated from tracked SQLite/WAL/SHM files and production services.

## P1 — Database architecture
1. Reconcile `database/migrations/001_postgresql_schema.sql` with SQLite, including app-owned user/session, examples, revision, AI suggestion, research collection, and ID sequence structures.
2. Verify PostgreSQL constraints, indexes, search strategy, UUID/public-ID mapping, and authentication lifecycle before adding a production driver.
3. Do not apply the draft PostgreSQL migration to any existing database.

## P1 — Deployment
1. Discover the intended Vercel project and verify Root Directory `apps/web`.
2. Verify output tracing includes root-owned `schemas` and `database` files.
3. Do not deploy or change production configuration without explicit approval.

## P2 — Architecture and quality
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent contracts only after public behavior and dependency boundaries are covered by tests.
3. Review the active ESLint flat config and resolve the non-blocking React Compiler/TanStack Table warning.
4. Verify pnpm use in every intended workflow before removing the legacy Bun lockfile.

## PR review
- PR #3 and PR #4 remain open; do not merge without explicit approval.
- Re-check CI on every new head and record the exact SHA.
