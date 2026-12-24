# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active branches
- Security hardening: `fix/security-public-data-boundaries` (PR #1 remains open).
- Workspace refactor: `refactor/pnpm-workspace-monorepo`.

## Completed in this iteration
- Moved the Next.js app, components, hooks, domain/service code, public assets, app types, and app configuration into `apps/web`.
- Added pnpm workspace orchestration and shared TypeScript configuration.
- Kept database migrations, SQLite database/WAL/SHM files, JSON schemas, docs, and design-system assets at the repository root.
- Added root scripts, Docker workspace support, CI workflow, and monorepo documentation.
- Stabilized SQLite and JSON Schema path resolution against the workspace root.
- Preserved the previous security hardening changes by branching from its open PR head.

## Verification
- GitHub tree inspection confirms the move was applied as one tree operation and root data/database/schema paths remain.
- No local checkout or package installation was available; lint, typecheck, tests, Docker build, and Next.js production build have not been run.
- A pnpm lockfile is not yet committed. Run `pnpm install`, commit `pnpm-lock.yaml`, then use frozen installs.

## Remaining
- Validate the workspace with Node 22 and pnpm 10.6.5.
- Review Vercel Root Directory and tracing behavior with a deployment preview.
- Extract stable ACL contracts and Arabic normalization into separate packages only after dependency analysis and tests.
- Remove legacy `bun.lock` only after pnpm installs are reproducible.
