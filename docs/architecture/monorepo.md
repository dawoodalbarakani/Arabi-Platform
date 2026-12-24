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

Run `corepack enable && pnpm install` at the repository root. Commit the generated `pnpm-lock.yaml` before enabling frozen installs. The legacy `bun.lock` remains during the package-manager transition and is not used by pnpm.
