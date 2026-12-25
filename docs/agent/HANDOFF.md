# Handoff

## Current repository state

- The pnpm workspace monorepo and earlier security hardening changes are present on `main`.
- PR #3 (`chore/ci-and-project-status-cleanup`) remains open; GitHub Actions run #51688540561 passed.
- PR #4 (`fix/docker-compose-postgres-secrets`) remains open; GitHub Actions run #51689009108 passed, including `web` and `commit-lockfile`.
- PR #4 hardens PostgreSQL Compose defaults: empty password fallback (so initialization must be configured), loopback-only port binding, and a readiness healthcheck.

## Architecture and data safety

The Next.js app lives in `apps/web`; database files, migrations, schemas, docs, and design-system assets remain at the repository root. Existing SQLite and WAL/SHM artifacts are tracked user data and must not be moved, deleted, mounted into disposable tests, or modified.

## Verification status

1. CI for PRs #3 and #4 passed. Docker image build does not prove container runtime or persistence.
2. Docker Compose runtime and SQLite persistence remain unverified. The authorized Development host was reachable, but no repository checkout was found under `/root`; the Production server was not accessed.
3. The connected Vercel team currently reports no Git-linked projects, so Root Directory `apps/web` and output tracing have not been verified against a real project.
4. PostgreSQL migration and production connection configuration still require review; do not apply migrations to existing data.

## Safety and approvals

- Use only disposable named volumes and disposable databases for runtime tests.
- Never run migrations against production or tracked SQLite data.
- Never use default credentials; PostgreSQL profile startup must require a real `POSTGRES_PASSWORD`.
- Do not merge PRs, deploy, or change repository protections without explicit approval.
