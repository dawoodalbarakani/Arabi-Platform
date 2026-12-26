# Handoff

## Current workflow
- Source changes are made through GitHub repository operations and verified through GitHub Actions.
- Never use MKTerminal2 or the Development device again for this project.
- Main HEAD at this handoff: `666941ff488fa32e58644f812e5357eb2b90ab0e`.
- PRs #1, #2, #4, #5, #6, #7, #8, and #9 are merged. PR #3 was closed as superseded. No open PRs were reported after PR #9.
- PR #5 final-head CI run #51894579487 passed.
- PR #6 final-head CI run #51895819591 passed, including isolated PostgreSQL Compose initialization.
- PR #7 final-head CI run #51897009781 passed, including schema drift guard.
- PR #8 final-head CI run #51897431098 passed.
- PR #9 final-head CI run #51897922590 passed.
- Current workflow branch is `main`.

## Current architecture
- SQLite is the only supported application database.
- PostgreSQL is a standalone Compose schema test service. There is no application driver or repository, and `ACL_DB_DRIVER`/`ACL_DATABASE_URL` are not consumed.
- The draft PostgreSQL migration has 22 tables vs 28 in SQLite, seven SQLite-only tables, one PostgreSQL-only table, and ten shared tables with column drift.
- SQLite runtime adds `user_saved_entries`, `acl_rate_limit`, and FTS5 `lexical_fts`.
- `pnpm check:schema-parity` statically guards the documented table/column inventory and runs in CI.

## Safety
- Do not inspect, modify, delete, move, or mount tracked SQLite/WAL/SHM files.
- Do not run migrations against production or any existing database.
- CI PostgreSQL tests use a unique Compose project, disposable named volume, isolated network, no published host port, and exact-name cleanup.
- Do not stop or modify unrelated containers/services.
- No deployment, branch-protection changes, or PostgreSQL application enablement.

## Skill workflow
The requested Wondel `recommend_skills`, `get_skill`, `load_skill`, and `get_journey` tools are not exposed by the connected MCP catalog. The available agentic engineering workflow skill was loaded and followed as an alternative; no Wondel calls are claimed.

## Next engineering sequence
1. Design canonical schema and authentication parity before implementing a PostgreSQL driver.
2. Verify the connected Vercel project, Root Directory, and output tracing when available.
3. Continue domain-boundary inventory before extracting shared packages.
