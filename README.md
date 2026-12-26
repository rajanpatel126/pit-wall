# The Pit Wall

A personalized Formula 1 dashboard. Choose a favorite driver to follow race schedules, standings, results, driver statistics and paddock news in a team-themed dashboard.

The weekend briefing shows the next Grand Prix, its published session times in the browser's local time, and a countdown to the next scheduled session. Shortcuts lead to race replay, private predictions and paddock news. The color mode selector offers System, Light and Dark. System follows the device preference, including changes while the page is open. An explicit selection persists in the browser independently of the driver profile.

The briefing, selected race weekends, and race detail pages use photos from `public/images/circuits/`. The manifest in `src/lib/circuit-photos.json` maps each circuit ID to its WebP, JPEG or AVIF file, crop position, alt text and source. Selected weekends display the entire photo at its native aspect ratio. The UI links to the publisher or displays the photographer and license where available. Verify reuse rights before publishing replacement photos.

See the [Pit Wall playbook](PIT_WALL_PLAYBOOK.md) for the two-host race analysis format, publishing workflow and measurement plan.

## Race decisions

The [Silverstone decision](/moments/silverstone-2024-lap-38) is public and requires no profile. The page is prerendered from a reviewed OpenF1 snapshot in `src/lib/race-moments.ts` and validated against the archived race and car numbers at build time. It makes no live telemetry requests. Add new moments only after reviewing the raw lap starts, pit records, stints and commentary. The public link and social preview omit the viewer's choice.

The [Spa decision](/moments/spa-2024-lap-26) uses OpenF1 session 9574. The replay shows recorded lap starts and distinguishes Russell's on-track finish from his official disqualification. [My calls](/moments) lists decisions from 2023 onward, with season and unanswered filters and the latest challenge for each.

The dashboard and My calls share a weekly challenge that resets on Thursdays at 00:00 UTC. It prioritizes unanswered decisions involving the favorite driver, then other unanswered races. When every decision has an answer, it offers a replay. The browser remembers the week's selection for each driver so fans can review the result and challenge a friend without voting again. Signed-in fans use account history. Guests can use local answers during outages. The separate weekend call uses the upcoming race and last published result and is independent of league scoring.

After a choice or skip, **Open race replay** loads the matching season and round on demand. The player verifies the OpenF1 session key and pauses at the first recorded crossing by either featured driver on the decision lap. Restart returns to the first position update. The reviewable lap sample and discussion remain available during provider outages. No dashboard profile is required.

Run the owner migration before deployment. It installs the shared calls, challenges, account sessions, weekend calls and name reports in `db/002_calls.sql`. Without storage, the public reveal and local history work. Shared votes count one first answer per browser or linked account. Only the creator and first other participant can compare. The invite fragment carries the challenge ID alone. Keep the browser cookie or link an account. The dashboard profile stays local.

### Optional Google sign-in and newsletter

Create a Google OAuth **Web application** with authorized redirect URI `https://pit-wall-three.vercel.app/api/auth/google/callback`. Set `PIT_WALL_ORIGIN=https://pit-wall-three.vercel.app`, `GOOGLE_CLIENT_ID` and the secret `GOOGLE_CLIENT_SECRET` in Vercel Production and redeploy. For local testing use a separate client and `http://localhost:3000/api/auth/google/callback`. Only the OpenID subject is used. Signing in for the first time links the current browser's calls and leagues. Returning accounts restore their linked history without merging other guest sessions. Login lasts 30 days. Sign out from My calls. Google sign-in never subscribes a fan to email.

Set `GHOST_SIGNUP_URL` to the HTTPS signup link from the Ghost publication. Ghost handles opt-in, unsubscribe and delivery. Run `npm run newsletter:draft -- silverstone-2024-lap-38` or omit the slug for the weekly choice. Review the generated Markdown and chart, then schedule it in Ghost. The script never sends messages.

Run `npm run calls:report` with the database URL in the process environment for counts of first calls, recorded reveals, challenges, answered challenges, and repeat weekend callers in 2027. The report distinguishes consecutive weekend calls from dashboard visits. A dashboard return counts when the same session opens the dashboard during both consecutive race weekends, using the published weekend start through race day in UTC. The report also counts unresolved nickname reports. Review reports in Neon using the owner role. Reset an inappropriate name by updating only the reported member whose current display name matches the report. The English filter and rate limit reduce abuse but still require human review.

### Optional launch measurement

Enable [Vercel Web Analytics](https://vercel.com/docs/analytics/quickstart) and [Speed Insights](https://vercel.com/docs/speed-insights/quickstart) in the project before setting `NEXT_PUBLIC_MOMENT_METRICS` and rebuilding. The default is off. Use `basic` for page views and performance, or `events` for the additional [custom events](https://vercel.com/docs/analytics/custom-events) on supported plans. Only public moment pages load these integrations. The URL filter keeps the path and removes query strings and fragments. No browser identifier is added by Pit Wall.

For a creator post use a link such as `/moments/silverstone-2024-lap-38?via=youtube&host=strategist`. Supported channels are `youtube`, `instagram`, `tiktok`, `x`, `threads`, `linkedin`, `newsletter`, `weekly` and `share`. Hosts are `strategist`, `reality` and `joint`. Other values are discarded. In events mode, confirm `moment_view`, `decision_made`, `outcome_view`, `evidence_opened`, `challenge_answered` and `share_completed` in the analytics dashboard. A share is counted only after native sharing or copying succeeds.

In events mode, `weekly_return` counts the first weekly challenge visit in a browser that also opened a weekly challenge in the preceding UTC week. Only the last week number is stored locally. The count measures returning browsers and excludes visits without writable storage. It cannot establish unique fan retention across devices.

## Getting started

Use Node.js 24 LTS and npm. The lockfile pins the dependency tree for reproducible installs.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and complete onboarding. No environment variables or database setup are currently required. Internet access is needed for dependencies, the Geist font and live data.

On Windows, use `npm.cmd` in PowerShell if the npm script is blocked by execution policy.

## Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile |
| `npm run dev` | Start Next.js with hot reload |
| `npm run lint` | Run ESLint |
| `npm test` | Run season and schedule regression tests |
| `npm run build` | Compile and type-check the production app |
| `npm run test:e2e` | Smoke-test the production build in Chromium on port 3101 |
| `npm start` | Serve the production build |

Install the headless browser for the end-to-end suite with `npx playwright install --only-shell chromium`, then run `npm run build` and `npm run test:e2e`. The suite starts its own loopback server, disables hosted and embedded league storage and paid live access, and tests onboarding, archival data, layout, invitation handling and provider-error recovery. It uses archived data or explicit browser fixtures for external services. An existing application on port 3100 can continue running during browser tests against the existing production build.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/app/` | Next.js App Router pages, layout and global theme |
| `src/app/api/` | Server-side data endpoints |
| `src/components/onboarding/` | Name and favorite-driver selection |
| `src/components/dashboard/` | Dashboard sections and navigation |
| `src/components/ui/`, `src/components/motion/` | Shared UI and animation components |
| `src/lib/` | Driver/team metadata, profile store and utilities |
| `src/types/` | External API types |
| `public/flags/` | Bundled country flags for calendar and driver views |

The stack is Next.js 16, React 19, TypeScript, Tailwind CSS 4, SWR, Zustand, Framer Motion and shadcn/ui.

## Data and profiles

The app uses Jolpica for active-season standings, schedules and race results, OpenF1 for sessions and telemetry, and Motorsport.com RSS for news. Completed seasons from 1950 through 2026 are served from a compact, versioned [F1DB archive](data/history/README.md) licensed under CC BY 4.0. The archive contains schedules, standings, race and sprint classifications, qualifying, fastest laps and career statistics as of December 6, 2026. It makes historical data available independently of provider outages. An unavailable external service may still affect active-season data and optional telemetry.

The circuit guide and overview use all 160 recorded historical layouts from Jules Roy and [F1DB](public/circuit-layouts/README.md), including season-specific course lengths, turns, race laps and distances. Upcoming weekends use 40 bundled reference layouts from [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2), distributed under the MIT license in `public/circuits/LICENSE.txt`. This keeps the maps available independently of external requests. Reference lengths and track configurations may differ by season; altitudes are approximate.

Profiles are persisted in the browser via Zustand under `pit-wall-profile`. Use **edit profile** on the dashboard to open the driver picker at `/profile`. The saved driver is preselected when available. **Change name** edits the existing name. **Save changes** updates the profile and **Cancel** discards the draft. Automatic season selection follows the current UTC calendar year and advances to the upcoming season after all scheduled race dates have passed and the next calendar is available. Users can browse any season from 1950 through next year. APIs without a `season` query default to the current UTC calendar year. The profile's favorite driver and team are independent of historical season selection.

The locally maintained driver catalog in `src/lib/teams.ts` includes the confirmed 2027 lineup and preserves former favorites. Review the roster before each new season. The [published FIA 2027 session timetable](https://www.fia.com/events/fia-formula-one-world-championship/season-2027/2027-fia-formula-1-start-times) serves as a dated fallback when Jolpica has no schedule and supplements partial schedules when the published event details agree. Before the first race, the dashboard labels and displays the preceding season's standings and completed race statistics.

Race and sprint classifications show the winner’s time and same-lap finishing gaps, with lap deficits and retirement reasons where available. The race weekend hub lets fans choose a round, view practice, qualifying, sprint and race schedules in local time or UTC, count down to the next scheduled session and explore published race, qualifying and sprint classifications. Qualifying and sprint result panels load on demand and show recorded session times where available. Calendar cards link directly to the corresponding weekend. The 2027 fallback identifies all ten sprint weekends and includes all 120 published session starts. Scheduled start times do not establish live session status.

Teammate Battle compares two drivers' official season points and wins, head-to-head qualifying positions, and classified race finishes in shared rounds. When qualifying data is unavailable, the comparison can show explicitly labeled starting-grid positions. Missing results remain unavailable, and retired or non-classified race finishes are excluded from the comparison. Race result consumers reuse paginated season results with shared in-flight requests and cache complete responses. Individual race views can request a smaller result set when it is available. The dashboard shows a retry control when core schedule, standings or result requests fail and limits automatic retries.

Championship progression loads race and sprint scoring data on demand for the top eight drivers, with a chart and accessible totals. The chart reflects points earned on track and the legend reports official championship standings separately.

Calendar export supports `.ics` downloads and a subscription URL that can be added to a calendar application. Choose a 15-, 30- or 60-minute calendar reminder for timed sessions. Calendar clients control actual notification delivery and subscription refresh intervals; date-only schedules export all-day entries without fabricated start times.

Race replay matches the selected race to its historical OpenF1 race session (2023 onward), loads position updates and available race-control messages, and provides playback, scrubbing, adjustable speed and a timing tower. The replay clock shows the leading lap, actual race distance and recorded chequered flag when available. Toggle the timing tower between the interval to the car ahead and the gap to the leader. Samples older than 12 seconds are omitted. Driver codes and constructor colors come from the selected race’s classification. Race-control messages accumulate in a scrollable, newest-first history up to the selected replay time. Restarting clears the history and seeking backward removes later messages. Timing data is requested only when a user loads a replay.

**Show track map** adds an overhead view inspired by [Tom Shaw's F1 Race Replay](https://github.com/IAmTomShaw/f1-race-replay). The circuit is traced from a complete OpenF1 lap, and the cars follow approximate recorded location samples. The replay preloads upcoming track segments and waits at a segment boundary if the next one is still loading. Cars disappear during telemetry gaps, and replay can continue in the timing tower if locations are unavailable. Confirmed retirements use published timestamps when available and otherwise use an estimate from the car's last recorded timing.

The UI uses Geist for interface text and Geist Mono for timing. Calendar and driver flags use local images, so they render consistently across browser emoji fonts.

Live race centre is optional. Copy `.env.example` to `.env.local` and set `OPENF1_LIVE_ENABLED=true`, `OPENF1_USERNAME` and `OPENF1_PASSWORD` only with an OpenF1 subscription that permits the intended use and distribution. The server exchanges credentials for a short-lived token, keeps it out of the client bundle and refreshes a shared timing snapshot approximately every 30 seconds while the centre is open. With no credentials configured, the app displays the unavailable live-feed state. See [OpenF1 authentication](https://openf1.org/auth.html).

## Prediction leagues

After onboarding, the dashboard automatically enrolls each browser session in PIT-League for the active or upcoming season. The global leaderboard starts each member at zero and uses a generated public alias. Profile names stay local. Private leagues use the chosen display name and distinguish duplicate names with a short member ID. A new browser or an expired session creates a new membership.

The server locks predictions at the published Grand Prix start. Only picks saved before the effective deadline count. Scores are calculated from official results when the leaderboard loads. The global league has no user owner. In private leagues, owners can delete the league and members can leave through League settings. Both actions require the exact league name. Deletion also invalidates invitations and removes all predictions. Leaving removes only the departing member's predictions.

Run the migration again on existing databases before enabling league management. It installs the checked removal function and grants execution to the corresponding PIT-WALL runtime role. For other hosted setups, grant only EXECUTE on `public.pw_remove_membership(uuid, text, text, text)` to the app role.

Hosted prediction leagues use PostgreSQL. Run `npm run db:migrate` with a direct owner connection in the process environment before deploying. The additive migrations create the league and call tables. Use a separate, restricted role with a pooled URL for the server-side `DATABASE_URL`. Hosted connections verify TLS certificates.

The Neon project PIT-WALL has one branch, `main`. Select that branch in the Neon console and open its Databases view. The database name is the path in the URL. Each app role can access only its own database.

| Environment | Database | Runtime role | Configuration |
| --- | --- | --- | --- |
| Vercel Production | production | pw_production_app | Set the pooled URL as a sensitive production-only DATABASE_URL, then redeploy. |
| Local development | local-dev | pw_local_app | Use a pooled URL in the ignored .env.development.local file. Restart the dev server after changes. |
| Preview and CI | None by default | None | Leave DATABASE_URL unset. Tests use an isolated database or fixtures. |

Both databases share the same Neon compute and storage quota. Inactive tabs and off-screen league panels pause automatic refresh. The panel refreshes on return and offers a retry after failures. Verify the deployed `/api/leagues` response has `configured: true`. The initial hosted connection checks all six tables. An unset database gives `configured: false`, while an inaccessible database or missing schema gives HTTP 503.

For offline testing, leave DATABASE_URL unset, set PREDICTION_LOCAL_DB=true in .env.local and bind Next.js to localhost. That mode uses a separate embedded PostgreSQL-compatible database in .local-data/predictions and is disabled on Vercel. Existing embedded leagues stay there when switching to Neon. The rest of the site runs without either database configuration.

Members create an invite-only league or join with a random invitation code or shareable link. Invitation links carry the code in a URL fragment, retain it during onboarding, and prefill the join form for explicit confirmation. Membership uses a server-managed random HttpOnly session cookie, stored as a hash in the database. Keep the cookie to retain access from that browser. Successful authenticated activity renews the cookie and extends active database sessions when they enter their final 90 days, allowing a league to span multiple seasons. Expired sessions stay expired. Invitations can be rotated by the owner. Each member predicts three distinct podium finishers, with 3 points for an exact position and 1 for a correct podium driver in another position. Other members' picks remain concealed until the server-calculated deadline. When precise start times are unavailable the deadline uses the earliest published weekend date at midnight UTC; saved deadlines can move earlier but never reopen a locked round. Scores are calculated from published official podium results, and missing results are left unscored. Confirmed local rosters are supplemented with official active-season drivers when they become available.

Use a database account scoped to the application's tables. League mutations are limited to 40 requests per ten minutes per trusted Vercel IP (one shared bucket on other hosts), stored as keyed hashes with short-lived counters. Additional hosting-level protection can be configured for large deployments. CI exercises the migration, membership boundaries, rate limits and deadline rules using a local PostgreSQL-compatible PGlite test database.

## Working together

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the shared Git and review workflow and [AGENTS.md](AGENTS.md) for repository-specific instructions for AI coding tools.
