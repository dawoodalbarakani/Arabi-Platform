# Handoff

Resume from branch `fix/security-public-data-boundaries`; do not restart the work or modify `main`.

The latest increment hardens publication boundaries, review authorization, initial administrator setup, and login/TTS rate limiting. Read `docs/agent/STATUS.md` and `docs/agent/NEXT.md` first.

Before further edits:
- Obtain a real project checkout or execution workspace.
- Read `AGENTS.md` and the installed Next.js agent guidance under `node_modules/next/dist/docs/`.
- Inspect the full branch diff and run lint, typecheck, focused tests, and build.
- Prioritize regression tests and any issues found by those checks.
- Preserve the Arabic lexicographic schema, 11-state workflow, independent approval rule, and existing shadcn/Tailwind design system.
- Use UI UX Pro Max for the queued responsive RTL/LTR audit.
- Do not delete database files, rewrite history, merge, or deploy without explicit approval.

No tests or builds have been claimed as passing in the GitHub-only execution environment.
