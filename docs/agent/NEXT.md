# Next Tasks

## P0 — Integration and CI
1. Synchronize `feat/sqlite-path-resolution-tests` with current `main` after PR #4 merged.
2. Re-run the complete GitHub Actions workflow on the final PR #5 head and inspect every job/step.
3. Review the final PR diff for unintended changes and merge only after the final CI is green.

## P1 — Database architecture
1. Reconcile `database/migrations/001_postgresql_schema.sql` with SQLite, including user/session, examples, revision, AI suggestion, research collection, and ID sequence structures.
2. Verify PostgreSQL constraints, indexes, search strategy, UUID/public-ID mapping, and authentication lifecycle before adding a production driver.
3. Do not apply the draft PostgreSQL migration to any existing database or enable PostgreSQL in the application before parity tests pass.

## P1 — Deployment
1. Discover the intended Vercel project and verify Root Directory `apps/web`.
2. Verify output tracing includes root-owned `schemas` and `database` files.
3. Do not deploy or change production configuration without explicit approval.

## P2 — Architecture and quality
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent contracts only after public behavior and dependency boundaries are covered by tests.
3. Review the active ESLint flat config and resolve the non-blocking React Compiler/TanStack Table warning.
4. Verify pnpm use in every intended workflow before removing the legacy Bun lockfile.
5. Review RTL/LTR behavior, keyboard accessibility, responsive navigation, and loading/empty/error states before proposing UI changes.

## Operational constraints
- GitHub and GitHub Actions only; never use MKTerminal2 or the Development device.
- Do not modify tracked SQLite/WAL/SHM data, production services, or production databases.
- No deployment, branch-protection change, or PostgreSQL enablement without explicit approval.
