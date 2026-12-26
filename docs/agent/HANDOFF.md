# Handoff

## Current repository state
- Development checkout: `/root/work/Arabi-Platform`.
- Branch: `fix/docker-compose-postgres-secrets`.
- Last verified checkout head before documentation refresh: `140bcb50e12cb4bfab6cbd52409ccc073cdd429f`.
- PR #3 (`chore/ci-and-project-status-cleanup`) remains open, 3 commits ahead of `main`, 0 behind.
- PR #4 (`fix/docker-compose-postgres-secrets`) remains open, 12 commits ahead of `main`, 0 behind.
- PR #4 CI run #51716571036 passed on head `140bcb50e12cb4bfab6cbd52409ccc073cdd429f`.

## Verified in this iteration
1. `pnpm install --frozen-lockfile` completed successfully on Development.
2. Both default and production-profile `docker compose config --quiet` validations passed.
3. Official `postgres:16-alpine` startup refused an empty `POSTGRES_PASSWORD`.
4. A disposable PostgreSQL container using tmpfs storage reached `healthy` with `pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"`; the test container auto-removed.
5. The Compose PostgreSQL startup test could not proceed because host port 5432 is already bound by an unrelated existing PostgreSQL service. No existing service was stopped or modified.

## Not yet verified
- Local `pnpm lint` exited 0 with one warning at `components/research/research-portal-client.tsx:164` (`react-hooks/incompatible-library`, TanStack Table). Local `pnpm typecheck` exited 0. The TypeScript test command passed 51/51.
- Compose-managed PostgreSQL container startup with a non-conflicting temporary port override.
- Docker web container startup and `/api/v1/health`. A local Compose `run --build` was stopped during fresh dependency installation after 329/1,072 packages downloaded; no web container was created. The only test resources created were the empty volume `arabi-prcheck-web-20261226_acl_data` and network `arabi-prcheck-web-20261226_default`, which need exact-name cleanup when Development SSH is available.
- SQLite volume persistence after container recreation.
- Relative and absolute `ACL_SQLITE_PATH` behavior.
- PostgreSQL migration parity: the draft contains 22 tables while SQLite contains 28. PostgreSQL is missing `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, and `id_sequence`; do not enable the PostgreSQL app driver or migrate existing data.
- Vercel Root Directory and output tracing against the actual project.

## Architecture and data safety
The Next.js app lives in `apps/web`; migrations, schemas, docs, and design-system assets remain at the repository root. Tracked SQLite, WAL, and SHM files under `data/` are user data: do not move, delete, mount into disposable tests, or modify them.

## Resume sequence
1. Check Development SSH diagnostics and confirm the checkout is still clean and at the expected branch/head.
2. Inspect Docker state before creating any test resources. Use a temporary Compose override to remove or change the PostgreSQL host port binding; never touch the service already using 5432.
3. Use only uniquely named disposable volumes/databases for web and PostgreSQL tests.
4. Run local lint, typecheck, and `cd apps/web && pnpm dlx tsx@4.20.6 --tsconfig tsconfig.json --test 'lib/**/*.test.ts'` when host load permits.
5. Reconcile PostgreSQL/SQLite schema and auth parity before any PostgreSQL enablement; review app module boundaries without applying migrations to existing data.
6. Re-run CI after documentation or code changes and record the exact head SHA.

## Skill workflow limitation
The requested Wondel `recommend_skills` / `get_skill` / `load_skill` / `get_journey` tools are not exposed by the connected MCP tool catalog. Do not claim those calls were made; resume that workflow when the Wondel server tools are available.

## Safety and approvals
- Never run migrations against production or tracked SQLite data.
- Never stop or modify unrelated containers or services.
- Do not merge PRs, deploy, or change repository protections without explicit approval.
