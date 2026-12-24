# المعجم العربي الشامل (ACL) — Arabic Comprehensive Lexicon

A full-stack digital Arabic lexicographic knowledge management platform faithful to [`dawoodalbarakani/arabic-comprehensive-lexicon`](https://github.com/dawoodalbarakani/arabic-comprehensive-lexicon) (`ACL-FOUNDATION-001`, `ACL-EDITORIAL-001`, `ACL-ENTRY-001 v1.0`, `ACL-DATA-001 v1.0`).

## Quick Start

```bash
npm install
npm run build
npm start
```

The platform defaults to **SQLite (`node:sqlite` + FTS5)** persisted to `./data/acl.sqlite` with automatic schema migration and idempotent seed data (including the 4 exact upstream ACL examples plus clearly labeled demonstration entries).

For PostgreSQL production deployments, use `database/migrations/001_postgresql_schema.sql` and `docker-compose.yml` (`--profile production`).

## Key Features

- **Public Lexicon**: `/`, `/search`, `/entry/[id]`, `/roots`, `/root/[root]`, `/dialects`, `/domains`, `/sources`, `/about`, `/api-docs`
- **Research Portal**: `/research` (TanStack Table evidence matrix, semantic relations explorer, UTF-8 CSV & ACL JSON v1.0 export)
- **Editorial & Governance Console**: `/admin`, `/admin/entries/new`, `/admin/entries/[id]` (first-run admin claim setup, RBAC users, multi-section entry editor, 11-state workflow, independent approval rule, immutable revision snapshots, Ajv JSON Schema validator & importer, optional AI draft assistant)
- **Three-Tier Arabic Normalization**: Preserves original source text untouched while maintaining conservative and extended search keys.
- **UI System**: Next.js 15 App Router, React 19, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide icons, Arabic RTL primary + English LTR toggle, Light/Dark themes.

## Architecture Documentation

- `docs/architecture/overview.md`
- `docs/architecture/domain-model.md`
- `docs/architecture/decisions.md`
- `schemas/acl-entry.schema.json`
- `database/migrations/001_sqlite_schema.sql`
- `database/migrations/001_postgresql_schema.sql`
