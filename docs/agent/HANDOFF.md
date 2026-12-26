# Handoff

## Current workflow
- All source changes are made through GitHub repository operations and verified through GitHub Actions.
- Do not use MKTerminal2 or the Development device again for this project.
- Current implementation branch: `feat/sqlite-path-resolution-tests`.
- Main contains PR #4's PostgreSQL Compose hardening, merged as `6ef1b91049b184309f931d447a4bb097fd5325ae`.
- PR #3 is redundant: its frozen-lockfile CI change and status/next/handoff documentation updates are included and extended by PR #4. Close PR #3 as superseded.
- PR #5's original head is `662bb11c021e747b6e8d9c4aff008627c937c482`; CI run #51893580779 passed, but the branch must be synchronized with the newer main commit and CI re-run before merge.

## Implemented on PR #5
1. Extracted `resolveSqlitePath` to `apps/web/lib/db/sqlite-path.ts`.
2. Updated `apps/web/lib/db/sqlite.ts` to use the extracted resolver while preserving path semantics.
3. Added `apps/web/lib/db/sqlite-path.test.ts` for default, relative, absolute, empty configuration, and parent-directory creation.
4. Added `.github/scripts/test-docker-runtime.sh`, which uses a unique disposable Docker container and named volume.
5. Extended CI to check the production image, `/api/v1/health`, absolute SQLite path, persistence across container recreation, and a workspace-relative SQLite path.

## Verified evidence
- PR #4 CI run [#51891524101](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51891524101) passed on `93f4baaeb873f28223a30f91ea782f4eee53aa09`.
- PR #5 CI run [#51893580779](https://github.com/dawoodalbarakani/Arabi-Platform/actions/runs/51893580779) passed on `662bb11c021e747b6e8d9c4aff008627c937c482`: frozen dependency install, lint, typecheck, TypeScript tests, Next.js build, Docker image build, and Docker runtime/SQLite volume persistence.
- Earlier local checks passed lint, typecheck, and 51/51 TypeScript tests; one non-blocking React Compiler/TanStack Table warning remains.
- Docker Compose configuration checks passed for default and production profiles.
- Disposable PostgreSQL image checks confirmed empty-password refusal and `pg_isready` health.

## Known limitations
- PostgreSQL migration parity is incomplete: 22 draft PostgreSQL tables versus 28 SQLite tables. Missing structures include `acl_user`, `acl_session`, `sense_example`, `revision_snapshot`, `ai_suggestion`, `research_collection`, and `id_sequence`. Do not enable PostgreSQL or apply this migration.
- Vercel Root Directory and output tracing remain unverified; the connected team previously returned no Git-linked projects.
- No deployment has been performed.

## Data and resource safety
- Tracked SQLite, WAL, and SHM files are user data: do not move, delete, mount into disposable tests, or modify them.
- Do not stop or modify unrelated containers/services.
- The Development checkout and exact disposable volume/network previously created for testing were cleaned. No further device access is permitted for this project.

## Skill workflow limitation
The requested Wondel `recommend_skills`, `get_skill`, `load_skill`, and `get_journey` tools are not exposed by the connected MCP tool catalog. The available agentic engineering workflow skill was loaded and followed as an alternative; no Wondel calls are claimed.

## Resume sequence
1. Close PR #3 as superseded by PR #4's merged equivalent changes.
2. Update PR #5's agent docs to reflect PR #4's merge and the successful original CI run.
3. Ensure PR #5 merges cleanly with current `main`; resolve any overlap through GitHub commits only.
4. Re-run CI on the final PR #5 head; inspect all steps and the final diff.
5. Merge PR #5 only after the final head passes.
6. Continue with a read-only PostgreSQL/SQLite schema and authentication parity inventory; do not apply migrations or modify existing data.

## Approval boundaries
- Explicit approval has been given to complete this work and merge the reviewed PRs into `main`.
- Do not deploy, change branch protections, access Production for runtime testing, or modify production/SQLite data.
