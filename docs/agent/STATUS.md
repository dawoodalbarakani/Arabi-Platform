# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active branches
- Security hardening: `fix/security-public-data-boundaries` (PR #1 remains open).
- Workspace refactor: `refactor/pnpm-workspace-monorepo` (PR #2).

## Completed
- Moved the Next.js application into `apps/web` while retaining root database files, migrations, ACL schemas, documentation, and design-system assets.
- Added pnpm workspace orchestration, shared TypeScript settings, and committed `pnpm-lock.yaml`.
- Added workspace-aware SQLite and schema path resolution, Docker support, CI, and architecture docs.
- Repaired missing semantic-drift UI and added a conservative catalog-backed derivation adapter. The adapter deliberately does not fabricate morphological forms or assign unsupported patterns.
- Added unit tests for the derivation adapter and corrected active-node synchronization when navigating between root families.
- Enforced frozen lockfile installation in CI and Docker dependency stages.

## CI verification
GitHub Actions run #10 on commit `8c988aef40478a6915423efca53d9435fd5b8adf` completed successfully. The web job passed frozen dependency installation, lint, typecheck, Next.js production build, and Docker image build. The lockfile job also completed successfully.

## Remaining
- Add and run the existing Node tests with a TS-aware runner; verify the test inventory and scripts first.
- Verify Docker container startup and SQLite volume persistence using a disposable test volume, without touching tracked or production data.
- Verify Vercel Root Directory `apps/web` and output file tracing in the actual deployment project.
- Verify absolute and relative `ACL_SQLITE_PATH` behavior.
- Confirm PostgreSQL migration and production connection configuration.
- Extract stable contracts and Arabic normalization only after tests establish boundaries.
- Keep `bun.lock` until pnpm usage is verified in the deployment workflow.
- Do not merge or deploy without explicit approval.
