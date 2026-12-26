# Arabic Comprehensive Lexicon (ACL) — Architecture Overview

## 1. Mission & Origin Specification

This platform implements the **Arabic Comprehensive Lexicon (ACL)** domain specification from `dawoodalbarakani/arabic-comprehensive-lexicon` (`ACL-FOUNDATION-001`, `ACL-EDITORIAL-001`, `ACL-ENTRY-001 v1.0`, `ACL-DATA-001 v1.0`).

It is structured as a modular full-stack digital lexicographic platform separating:

- **Original Source Text** (never mutated)
- **Canonical Editorial Representation** (lemma & forms)
- **Conservative & Extended Search Keys** (derived, search-only)
- **Linguistic Analysis Layers** (morphology, pronunciation, etymology, semantic relations)
- **Evidence & Attribution** (sources, attestations, E1–E5 certainty classifications)
- **Editorial Governance** (11-state lifecycle, independent approval rule, immutable revisions, audit trail)
- **Optional AI Research Assistance** (always flagged as `is_ai_generated`, kept as drafts, never auto-published)

## 2. Runtime Topology

| Layer | Implementation | Notes |
|---|---|---|
| Frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 | Arabic RTL primary (`dir="rtl"`), English LTR toggle, Light/Dark themes |
| UI Component System | **shadcn/ui** (Radix UI primitives + CVA + Tailwind) | Exclusive UI library |
| Client State & Tables | TanStack Query, TanStack Table, React Hook Form, Zod | Zero hardcoded mock arrays in UI |
| Backend API | Next.js Route Handlers (`/api/v1/*`) | Strict domain/service/repository separation; API contracts match FastAPI/OpenAPI v1 design |
| Application Database | SQLite (`node:sqlite` + FTS5) | **Only supported runtime adapter**; file-backed, WAL mode, foreign keys enforced |
| PostgreSQL | Draft schema + isolated Compose service | **Not connected to the web app**; no PostgreSQL repository/driver or production-readiness claim |
| Schema Validation | Ajv + `ajv-formats` against `schemas/acl-entry.schema.json` | Validates imports/exports against ACL Entry v1.0 JSON Schema |
| AI Layer | Optional server-side `@google/genai` (`gemini-helium`) | Never required for core platform operation; never fabricates citations |

The PostgreSQL migration is a review-only draft. Its schema, data types, search implementation, and authentication model are not yet at parity with SQLite. See [PostgreSQL readiness](postgresql-readiness.md) and the [proposed canonical database contract](database-contract.md).

## 3. Three Core Experiences

1. **Public Lexicon (`/`, `/search`, `/entry/[id]`, `/root/[root]`, `/dialects`, `/domains`, `/sources`, `/about`, `/api-docs`)**
2. **Research Portal (`/research`, `/research/advanced-search`, `/research/relations`, `/research/morphology`)**
3. **Editorial & Admin Dashboard (`/admin`, `/admin/entries/new`, `/admin/entries/[id]`, `/admin/workflow`, `/admin/sources`, `/admin/import-export`, `/admin/audit-logs`, `/admin/users`)**

## 4. Module Boundaries

- `apps/web/lib/arabic/` — Deterministic Arabic text processing, 3-layer normalization, root formatting, highlighting
- `apps/web/lib/acl/` — Domain types, Zod validators, ACL JSON Schema validator (Ajv), export/import mappers
- `apps/web/lib/db/` — SQLite implementation (`node:sqlite` + FTS5), schema migration runner, idempotent seed data (clearly labeled as demonstration data)
- `apps/web/lib/auth/` — Password hashing (`crypto.scrypt`), session tokens, RBAC permission matrix, first-run admin claim bootstrap; currently coupled to SQLite persistence
- `apps/web/lib/services/` — Lexicon service, search service, editorial workflow engine (enforcing independent approval & published-entry sense invariant), audit & revision service
- `apps/web/lib/i18n/` — Bilingual Arabic (primary RTL) and English (LTR) dictionaries
- `apps/web/components/ui/` — Exclusive shadcn/ui component primitives
