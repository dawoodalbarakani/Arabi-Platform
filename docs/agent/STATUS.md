# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active branches
- Security hardening: `fix/security-public-data-boundaries` (PR #1 remains open).
- Workspace refactor: `refactor/pnpm-workspace-monorepo` (PR #2).

## Completed
- Moved the Next.js application into `apps/web` while retaining root database files, migrations, ACL schemas, documentation, and design-system assets.
- Added pnpm workspace orchestration and shared TypeScript settings.
- Added workspace-aware SQLite and schema path resolution, Docker support, CI, and architecture docs.
- Repaired missing semantic-drift UI and added a conservative catalog-backed derivation adapter. The adapter deliberately does not fabricate morphological forms or assign unsupported patterns.
- Added unit tests for the derivation adapter and corrected active-node synchronization when navigating between root families.

## CI findings
- Dependency installation succeeded under Node 22 / pnpm 10.6.5.
- ESLint completed with one existing React Compiler warning in the research portal and no errors.
- TypeScript initially failed because the semantic drift component and derivation-tree module were missing from the repository; both are now implemented on the workspace branch.
- A peer-dependency mismatch was found for ajv-formats and aligned to the resolver's Ajv 2.x peer requirement.
- Production build has not yet completed on the repaired branch.

## Remaining
- Re-run CI and address any newly exposed type/build errors.
- Generate and commit pnpm-lock.yaml from the pnpm 10.6.5 environment.
- Add test runner scripts and run all existing Node tests.
- Verify Docker runtime, SQLite volume persistence, and Vercel tracing.
- Extract stable contracts and Arabic normalization only after tests establish boundaries.
- Keep bun.lock until pnpm lockfile is committed and reproducible.
- Do not merge or deploy without explicit approval.
