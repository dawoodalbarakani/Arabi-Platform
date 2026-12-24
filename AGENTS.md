# Repository Guidance

## Workspace layout

- The repository root owns pnpm workspace orchestration, database migrations, persistent data, shared JSON schemas, documentation, and design-system assets.
- The Next.js application lives in `apps/web`.
- Shared TypeScript settings live in `packages/typescript-config`.
- Run workspace commands from the repository root with pnpm.

## Next.js agent guidance

This project uses a modern Next.js version with breaking changes. Before editing application code, read the installed guide from `apps/web/node_modules/next/dist/docs/` (or the package's resolved location under the pnpm virtual store). Follow current APIs and conventions.

## Data safety

- Never delete, overwrite, compact, or regenerate tracked SQLite databases or WAL/SHM files without explicit approval.
- Do not rewrite Git history, merge, or deploy without explicit approval.
- Treat `database/migrations` as append-only after a migration is applied to a shared environment.

## Application boundaries

- `apps/web/app`: routes, layouts, and API handlers.
- `apps/web/components`: React UI.
- `apps/web/lib`: ACL domain logic, services, auth, and persistence adapter.
- Keep domain extraction incremental and test public contracts before moving modules into shared packages.
