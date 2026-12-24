# Handoff

Continue from `refactor/pnpm-workspace-monorepo`, based on the still-open security PR branch.

Read `docs/agent/STATUS.md`, `docs/agent/NEXT.md`, and `docs/architecture/monorepo.md`.

The Next.js app lives in `apps/web`; database files, migrations, schemas, docs, and design-system assets remain at the repository root. Existing SQLite and WAL/SHM artifacts were not moved or deleted.

Before merging:
- Install with Node 22 and pnpm 10.6.5.
- Generate and commit `pnpm-lock.yaml`.
- Run lint, typecheck, tests, production build, and Docker build.
- Verify Next.js tracing and Vercel Root Directory behavior.
- Do not merge or deploy without explicit approval.
