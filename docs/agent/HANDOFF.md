# Handoff

## Current workflow
- Source changes are made through GitHub repository operations and verified through GitHub Actions.
- Never use MKTerminal2 or the Development device again for this project.
- Main includes merged PRs #1, #2, #4, #5, #6, and #7. PR #3 was closed as superseded.
- PR #5 merged as `1672e250f638b0392a9107f0a7ef737d865bdec2`; final-head CI run #51894579487 passed every step.
- PR #6 merged as `9bcc4fd6cab3107067a0527610d1fef780a84848`; final-head CI run #51895819591 passed every step.
- PR #7 merged as `ee6873538fa2c6ab904983e1d38601b8290afd27`; final-head CI run #51897009781 passed every step, including the schema drift guard.
- A post-PR #7 main push run has not yet been observed; PR #7's final head CI is green.
- Current branch: `docs/refresh-postgres-parity-status` (documentation-only status refresh).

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

## Resume sequence
1. Merge this documentation refresh after its CI passes.
2. Continue canonical data model and schema/auth parity design; keep PostgreSQL disabled.
3. Verify Vercel project/root-directory and output tracing when the connected project is available.
