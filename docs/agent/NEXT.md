# Next Tasks

## P0 — Integration
1. Verify post-merge main CI run #51894928848 on commit `1672e250f638b0392a9107f0a7ef737d865bdec2`.
2. Review and merge the PostgreSQL Compose readiness/audit PR only after its final CI is green.

## P1 — PostgreSQL adapter readiness
1. Reconcile all table and column differences between SQLite and PostgreSQL migrations.
2. Define a stable identifier strategy (UUID/internal IDs and public IDs) and compatible type mapping.
3. Design PostgreSQL equivalents for FTS5 search, Arabic search-key generation, and indexing.
4. Reconcile authentication/session, saved-entry, rate-limit, revision, AI, research-collection, and examples persistence.
5. Add repository/driver interfaces only after both implementations satisfy the same tested contract.
6. Add disposable PostgreSQL integration tests and SQLite/PostgreSQL behavioral parity tests.
7. Do not enable a PostgreSQL app driver or apply draft migrations to existing data before all gates pass.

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
