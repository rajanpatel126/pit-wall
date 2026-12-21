# The Pit Wall

A personalized Formula 1 dashboard for the 2026 season. Choose a favorite driver to follow race schedules, standings, results, driver statistics and paddock news in a team-themed dashboard.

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
| `npm run build` | Compile and type-check the production app |
| `npm start` | Serve the production build |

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
| `public/fonts/` | Local brand fonts |

The stack is Next.js 16, React 19, TypeScript, Tailwind CSS 4, SWR, Zustand, Framer Motion and shadcn/ui.

## Data and profiles

The app uses Jolpica for standings, schedules and race results, OpenF1 for sessions and telemetry, Motorsport.com RSS for news, and public circuit GeoJSON for track maps. Most requests go through local API routes, which use Next.js fetch revalidation. An unavailable external service may leave parts of the dashboard empty.

Profiles are persisted in the browser via Zustand under `pit-wall-profile`. Use **edit profile** on the dashboard to start onboarding again. The app currently targets 2026, including its local roster in `src/lib/teams.ts` and season-specific API queries.

## Working together

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the shared Git and review workflow and [AGENTS.md](AGENTS.md) for repository-specific instructions for AI coding tools.
