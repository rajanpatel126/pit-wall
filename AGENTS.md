# Repository guide for coding agents

Read `README.md` for setup and `CONTRIBUTING.md` for the shared development workflow.

## Architecture

- `/` renders onboarding (logo, name, favorite driver). `/dashboard` renders the personalized dashboard and redirects incomplete profiles to onboarding.
- `src/lib/store.ts` owns the persisted browser profile (`pit-wall-profile`). Preserve existing saved profiles when changing store fields, hydration or onboarding.
- `src/lib/teams.ts` owns driver and team metadata, colors and constructor ID aliases. Reuse its lookup functions wherever upstream constructor IDs are displayed.
- `src/app/api/*/route.ts` exposes server-side data to dashboard components using SWR. External API types live in `src/types/`.
- `src/app/globals.css` and `src/app/layout.tsx` define the theme, fonts and team colors. Reuse current CSS variables, shared components and animation primitives.
- `src/lib/season.ts`, `src/lib/use-season.ts` and `src/lib/schedule.ts` resolve season selection and published schedule data. Every season-sensitive SWR key includes the selected year.
- `src/lib/upstream.ts` bounds outbound data requests to known providers. Live OpenF1 access is optional and credentials remain server-side in `src/lib/live-openf1.ts`.
- `src/lib/season-results.ts` shares complete paginated results across consumers. Use its individual-race helper for a single round and preserve provider-error handling, request deadlines and data validation.
- `src/lib/history.ts` serves the pinned F1DB archive for completed seasons. Keep archived standings, results and schedules on the same source to preserve driver identities; use `isProfileDriver` for favorite-driver matching. Follow `data/history/README.md` when refreshing the archive.
- `public/circuits/` contains licensed reference layouts. Preserve the license and source attribution, and label historical layout differences when displaying circuit facts.
- `public/circuit-layouts/` contains the geometry corresponding to F1DB's archived layout IDs. Preserve the source attribution and use the importer rather than copying raw SVG markup into React.
- Private predictions are optional PostgreSQL-backed features. `db/001_prediction_leagues.sql`, `src/lib/league-store.ts` and `/api/leagues` own schema, session authorization, membership, invitations, deadlines and scoring. Preserve membership checks, parameterized queries, rate limits and private response caching.

## Development expectations

- Install with `npm ci`. Use npm for dependency changes and update the lockfile with them. Prefer the existing stack and components.
- Follow surrounding TypeScript and React conventions. Use strict types for new code and narrow uncertain upstream data at the boundary. Use client components when browser state, effects or interaction require them.
- Read relevant callers and API contracts before editing. Keep changes focused and preserve unrelated behavior and work in progress.
- Use `@/` imports for cross-directory imports. Keep feature-specific code within its existing dashboard or onboarding section.
- Consider responsive behavior, keyboard navigation, reduced motion, contrast and loading, error and empty states. Verify mobile and desktop when changing UI.
- Keep secrets in ignored environment files and out of client bundles, logs and commits. Document new configuration requirements.

## Formula 1 data

- Preserve the distinction between driver codes, driver IDs, team IDs and upstream constructor IDs. Reuse the established aliases.
- When combining Jolpica and OpenF1 data, match the actual race/session instead of assuming each provider's latest response refers to the same event.
- Consider race weekends, completed races, the offseason, missing results, API errors and rate limits. Keep missing values distinct from zero and avoid fabricated statistics.
- Preserve appropriate fetch revalidation and SWR refresh intervals. Avoid redundant upstream requests. Changes to season handling should account for API queries, local roster and displayed season labels together.

## Before handing off a change

1. Review the diff for unintended changes and check affected callers.
2. Run `npm run lint`, `npm test`, `npm run build` and `npm audit --audit-level=high`. Fix regressions caused by the change and report existing failures or checks that could not run.
3. For interactive or API changes, run `npm run test:e2e` after building and smoke-test the relevant route and profile lifecycle. The browser suite uses a separate server with prediction storage and paid live access disabled. For data changes, verify response shapes and failure/empty cases. Add focused regression tests when useful and feasible.
4. Update setup, architecture or configuration documentation when the change makes it inaccurate. Keep guidance grounded in the current code.
5. Summarize what changed, verification performed and remaining issues. Keep commits, pushes and pull requests within the authorization given by the developer.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
