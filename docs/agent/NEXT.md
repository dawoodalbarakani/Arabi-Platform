# Next Tasks

## P0 — Verify security changes
1. Run the project under the documented Node/Next versions and read the installed Next.js agent guidance.
2. Add regression tests for published-only access, editor/reviewer role boundaries, concurrent first-admin setup, and login/TTS throttling.
3. Verify admin dashboard still loads unpublished entries for authorized editors and that public pages do not serialize private entry/review data.
4. Add cleanup/retention for expired `acl_rate_limit` rows and validate proxy IP-header trust in the deployment topology.

## P1 — Data and export correctness
1. Implement paginated JSON/CSV exports without the current 100-entry ceiling.
2. Filter related records and aggregates consistently to published entries in all public views.
3. Review all API routes and server components for direct calls to `searchEntries`, `getEntryDetail`, or editorial stores.

## P1 — UI UX Pro Max
1. Audit the public lexicon and editorial workbench at 320–375, 390–430, 768, and desktop widths.
2. Define semantic design tokens using the existing Tailwind/shadcn system.
3. Verify Arabic RTL, English LTR, mixed-direction identifiers, keyboard navigation, focus, contrast, and reduced motion.
4. Improve empty/loading/error/success states without changing ACL workflow semantics.

## P2 — Production architecture
1. Reconcile the documented PostgreSQL production path with the actual database adapter and Docker configuration.
2. Establish reproducible install/build commands using the repository's selected lockfile.
3. Add CI for lint, typecheck, tests, and build.
4. Review tracked database/WAL files and Git history; do not delete or rewrite them without explicit approval.
