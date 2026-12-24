# Agent Status

## Project
Arabi Platform — Arabic Comprehensive Lexicon (ACL).

## Active branch
`fix/security-public-data-boundaries`

Base: `main` at `0dd05c15106ace1c8d01a9713a55c18a449a2ba1`.

## Completed in this iteration
- Public search, entry collection, suggestions, exports, homepage, comparison, root, entry-detail, and research views now default to published entries only.
- Public homepage/API metrics now aggregate only published entries and related published senses, sources, attestations, roots, forms, and relations; editorial event history and draft/review counts are withheld.
- Unpublished entry reads and bulk exports require an authenticated editorial role with write/review/approval/arbitration permissions.
- Review API access is authenticated and role-scoped; non-reviewers can see only threads in which they participate, and only reviewers can issue decisions.
- Admin entry and review server components check the session before serializing private editorial data.
- First-admin setup now uses a SQLite `BEGIN IMMEDIATE` transaction to serialize concurrent claims.
- Added persistent SQLite rate-limit counters for login attempts and neural pronunciation generation.
- Admin dashboard explicitly requests unpublished entries, relying on server-side authorization.
- Admin entry/review server pages validate the session cookie before returning private editorial data.

## Verification evidence
- GitHub branch comparison against `main` confirms the changes are isolated on the feature branch.
- Changed files were re-read from the feature branch after writes.
- Automated tests, TypeScript, ESLint, and production build were **not run**: this session has GitHub repository access but no checked-out project workspace or shell execution.
- The repository's `AGENTS.md` requires reading the installed Next.js agent docs before code changes; those `node_modules` docs are not available through the GitHub-only workspace.

## Known limitations
- The export endpoints still cap retrieval at the service's 100-item page size; full pagination is a separate task.
- SQLite-backed rate limits require all app instances to share the same persistent SQLite database; they are not a substitute for a distributed limiter in a multi-instance deployment.
- Tracked SQLite/WAL artifacts have not been deleted or rewritten.
- No UI layout was changed in this security increment; the UI UX Pro Max pass remains queued for the editorial and public lexicon journeys.
