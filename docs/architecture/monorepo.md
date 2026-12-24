# Monorepo Structure

| Path | Responsibility | Runtime |
|---|---|---|
| `apps/web` | Next.js lexicon, research portal, editorial console, and API | Node.js / Next.js |
| `packages/typescript-config` | Shared strict TypeScript presets | Build-time |
| `database` | SQLite and PostgreSQL migrations | Runtime bootstrap |
| `schemas` | ACL JSON Schema contracts | Runtime validation |
| `data` | Existing SQLite database and WAL/SHM files | Persistent data |

The web app may depend on workspace configuration and root-owned schema/migration assets. Shared domain packages are deferred until import boundaries are tested. Database access, auth/session logic, and Next.js route code remain application-owned during this migration.

The runtime resolves the repository root by locating the canonical SQLite migration and ACL JSON Schema. Relative `ACL_SQLITE_PATH` values are interpreted from that root; absolute paths are preserved.

Run `corepack enable && pnpm install --frozen-lockfile` at the repository root. The committed `pnpm-lock.yaml` is the source of truth for reproducible pnpm installs. The legacy `bun.lock` remains during the package-manager transition and is not used by pnpm.

## Verification status

The GitHub Actions workflow has passed dependency installation with the frozen lockfile, lint, typecheck, Next.js production build, and Docker image build. This validates image construction, not container startup or persistent-volume behavior.

For Vercel, configure the project Root Directory as `apps/web`; verify in the target Vercel project that the workspace root and tracing includes resolve the root-owned `database` and `schemas` directories. No Vercel deployment verification has been recorded yet.
