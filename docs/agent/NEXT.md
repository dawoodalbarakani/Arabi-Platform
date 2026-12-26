# Next Tasks

## P0 — Canonical database contract
1. Review `docs/architecture/database-contract.md` against the current SQLite behavior and ACL v1.0 JSON contract.
2. Resolve whether `entry_root_source` is a first-class domain relationship or a PostgreSQL-only draft artifact.
3. Inventory every existing internal ID before choosing UUID conversion or an explicit ID mapping strategy.
4. Approve atomic public-ID sequence semantics and cross-adapter transaction behavior.

## P1 — PostgreSQL adapter readiness
1. Reconcile all table and column differences between SQLite and PostgreSQL migrations.
2. Implement missing auth/session, rate-limit, saved-entry, revision, AI, research, sense-example, and ID-sequence persistence only after contract approval.
3. Define PostgreSQL equivalents for FTS5, Arabic search-key generation, and indexing.
4. Introduce repository/unit-of-work interfaces only after both implementations can satisfy the same behavioral contract.
5. Add disposable PostgreSQL integration tests and SQLite/PostgreSQL parity tests for CRUD, permissions, sessions, concurrency, editorial workflow, search, and recovery.
6. Do not enable a PostgreSQL app driver or apply draft migrations to existing data before all gates pass.

## P1 — Deployment
1. Discover the intended Vercel project and verify Root Directory `apps/web`.
2. Verify output tracing includes root-owned `schemas` and `database` files.
3. Do not deploy or change production configuration without explicit approval.

## P2 — Architecture and quality
1. Inventory imports for `lib/arabic`, `lib/acl`, `lib/services`, `lib/db`, and `lib/auth`.
2. Extract framework-independent contracts only after public behavior and dependency boundaries are covered by tests.
3. Resolve the non-blocking React Compiler/TanStack Table warning.
4. Verify pnpm use in every intended workflow before removing the legacy Bun lockfile.
5. Review RTL/LTR behavior, keyboard accessibility, responsive navigation, and loading/empty/error states.

## Operational constraints
- GitHub and GitHub Actions only; never use MKTerminal2 or the Development device.
- Do not modify tracked SQLite/WAL/SHM data, production services, or production databases.
- No deployment, branch-protection change, or PostgreSQL enablement without explicit approval.
