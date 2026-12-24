# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Repository state
- The pnpm workspace monorepo migration is merged into `main`.
- Security hardening is merged into `main`.
- PR #1 and PR #2 are both closed and merged; there are no open pull requests at the time of this update.
- Current `main` commit: `3515da519f3dfe6c26584a46fbb9ad37c9ab685b`.

## Completed
- Moved the Next.js application into `apps/web` while retaining root database files, migrations, ACL schemas, documentation, and design-system assets.
- Added pnpm workspace orchestration, shared TypeScript settings, and committed `pnpm-lock.yaml`.
- Added workspace-aware SQLite and schema path resolution, Docker support, CI, and architecture docs.
- Repaired missing semantic-drift UI and added a conservative catalog-backed derivation adapter. The adapter deliberately does not fabricate morphological forms or assign unsupported patterns.
- Added unit tests for the derivation adapter and corrected active-node synchronization when navigating between root families.
- Enforced frozen lockfile installation in CI and Docker dependency stages.
- Added the existing TypeScript test suites to CI using the pinned `tsx` runner.

## CI verification
- GitHub Actions run [#51684552335](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51684552335) completed successfully on the merged security and monorepo changes.
- The run passed dependency installation, lint, typecheck, TypeScript tests, Next.js build, and Docker image build.
- Docker container startup, live SQLite volume persistence, and production deployment have not yet been verified.

## Remaining
- Build and run Docker with a disposable named volume; verify startup and persistence across container recreation.
- Exercise relative and absolute `ACL_SQLITE_PATH` using disposable test databases only.
- Verify Vercel Root Directory `apps/web` and output file tracing in the actual deployment project.
- Confirm PostgreSQL migration and production connection configuration.
- Review Docker Compose production secrets and health/readiness behavior; never ship default credentials.
- Expand regression coverage for security boundaries and SQLite path handling without changing public ACL/API contracts.
- Extract stable contracts and Arabic normalization only after tests establish boundaries.
- Keep `bun.lock` until pnpm usage is verified in all intended workflows.
- Do not deploy or modify production data without explicit approval.
