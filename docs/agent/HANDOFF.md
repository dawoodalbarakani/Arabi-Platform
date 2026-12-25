# Handoff

## Current repository state

- The pnpm workspace monorepo and earlier security hardening changes are present on `main`.
- PR #3 (`chore/ci-and-project-status-cleanup`) remains open; GitHub Actions run #51688540561 passed.
- PR #4 (`fix/docker-compose-postgres-secrets`) remains open. It hardens PostgreSQL Compose defaults: no insecure password fallback, loopback-only port binding, and a readiness healthcheck.
- PR #4 CI was aligned with PR #3: strict frozen-lockfile installation, with the lockfile artifact and bot push job removed.
- Latest PR #4 CI run #51707882301 targets head `40a0f6ae1220073dbeb08256d20921d4c043be65` and is pending completion.

## Architecture and data safety

The Next.js app lives in `apps/web`; database files, migrations, schemas, docs, and design-system assets remain at the repository root. Existing SQLite and WAL/SHM artifacts are tracked user data and must not be moved, deleted, mounted into disposable tests, or modified.

## Verification status

1. PR #3 CI passed. Earlier PR #4 CI passed before the workflow alignment; latest aligned workflow run remains in progress.
2. CI image build does not prove container startup or persistence.
3. Docker Compose runtime and SQLite persistence remain unverified. The authorized Development host was reachable, but no repository checkout was found under `/root`; the Production server was not accessed.
4. The connected Vercel team currently reports no Git-linked projects, so Root Directory `apps/web` and output tracing have not been verified against a real project.
5. PostgreSQL migration and production connection configuration still require review; do not apply migrations to existing data.

## Safety and approvals

- Use only disposable named volumes and disposable databases for runtime tests.
- Never run migrations against production or tracked SQLite data.
- Never use default credentials; PostgreSQL profile startup must require a real `POSTGRES_PASSWORD`.
- Do not merge PRs, deploy, or change repository protections without explicit approval.
