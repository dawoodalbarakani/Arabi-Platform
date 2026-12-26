# Next Tasks

## P0 — Integration
1. Verify post-merge main CI run #51896251217 on commit `9bcc4fd6cab3107067a0527610d1fef780a84848`.
2. Merge the schema-drift guard PR only after its final CI is green.

## P1 — PostgreSQL adapter readiness
1. Approve a canonical logical data model independent of either SQL dialect.
2. Reconcile all table and column differences between SQLite and PostgreSQL migrations.
3. Define stable internal/public identifier generation and compatible type/default/nullability mappings.
4. Design PostgreSQL equivalents for FTS5, Arabic search-key generation, and indexing.
5. Reconcile authentication/session, saved-entry, rate-limit, revision, AI, research-collection, and examples persistence.
6. Add repository/driver interfaces only after both implementations satisfy the same tested contract.
7. Add disposable PostgreSQL integration tests and SQLite/PostgreSQL behavioral parity tests.
8. Do not enable a PostgreSQL app driver or apply draft migrations to existing data before all gates pass.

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
