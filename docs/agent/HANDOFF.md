# Handoff

## Current repository state

- The pnpm workspace monorepo and security hardening changes from PRs #1 and #2 are on `main`.
- PR #3 (`chore/ci-and-project-status-cleanup`) has a successful GitHub Actions run, including lint, typecheck, TypeScript tests, Next.js production build, and Docker image build. It remains open pending explicit merge approval.
- Current follow-up branch: `fix/docker-compose-postgres-secrets`.

## Architecture

The Next.js app lives in `apps/web`; database files, migrations, schemas, docs, and design-system assets remain at the repository root. Existing SQLite and WAL/SHM artifacts are tracked user data and must not be moved, deleted, mounted into disposable tests, or modified.

## Verification priorities

1. Keep CI strict with the committed pnpm lockfile.
2. Verify Docker container startup and SQLite persistence only with disposable named volumes and disposable databases.
3. Verify relative and absolute `ACL_SQLITE_PATH` behavior without touching tracked data.
4. Verify Vercel Root Directory `apps/web` and output file tracing in the actual deployment project.
5. Review PostgreSQL migration and production connection configuration before any production use.

## Safety and approvals

- Never run migrations against production or tracked SQLite data.
- Never use default credentials; PostgreSQL profile startup must require a real `POSTGRES_PASSWORD`.
- Do not merge PRs, deploy, or change repository protections without explicit approval.
