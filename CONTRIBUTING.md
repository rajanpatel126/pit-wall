# Contributing to The Pit Wall

Both maintainers and AI coding tools should use the same workflow so changes are reviewable and easy to merge.

## Branch workflow

The shared branch is currently `master`. Once both collaborators have repository access on GitHub, start each independent task from the latest shared branch.

```sh
git switch master
git pull --ff-only origin master
git switch -c feature/short-description
npm ci
```

Use `fix/` for bug fixes and `chore/` for maintenance tasks. Coordinate larger changes to shared files (global styles, the profile store, API contracts and dependencies) before starting parallel work.

After implementing your changes, run:

```sh
npm run lint
npm test
npm run build
npm audit --audit-level=high
npm run test:e2e
git status
git diff
```

Stage the intended files, commit with a descriptive message, and push the task branch when ready. Open a pull request targeting `master`. Ask the other collaborator to review changes, especially those affecting persistent state, external data, dependencies or the visual experience. Merge once relevant checks pass and review feedback is addressed.

GitHub Actions checks dependencies for high and critical advisories, runs lint and regression tests, builds the production app and runs Chromium smoke tests on pull requests to `master` and pushes to `master`, `feature/`, `fix/` and `chore/` branches. Install the headless Chromium browser for local tests with `npx playwright install --only-shell chromium`. Run these checks locally before opening a pull request.

Vercel's private-repository deployment check requires the commit author to have access to the connected Vercel project. A private Hobby project permits its team owner's commits; a shared private project uses the supported Pro team collaboration workflow. Both maintainers should retain their own Git author identities and link their Git provider accounts. A blocked Vercel deployment can therefore occur even when GitHub CI succeeds. See [Vercel's Git deployment documentation](https://vercel.com/docs/git#deploying-private-git-repositories) for current access requirements.

## Working with AI

- Tell your agent the intended outcome, constraints and acceptance criteria. Ask it to read `AGENTS.md` and the existing implementation first.
- Keep one feature or fix per branch. Use distinct branches or worktrees for concurrent agent sessions.
- Review the resulting diff before committing, including dependency, configuration and lockfile changes.
- Require an explanation of verification performed and known limitations. Validate important user flows yourself when possible.
- Place enduring project decisions in versioned documentation so other collaborators and agents can recover context independently of a chat history.

## Manual smoke test

When a change touches onboarding or the dashboard, use a clean browser profile for the first visit and complete all steps. Check that the team accent and driver match, refresh the dashboard to verify persistence, and test editing the profile. On a narrow mobile viewport, check navigation and relevant dashboard sections for overflow. Watch for failed data requests and ensure loading and empty states remain understandable.

For API changes, check the affected route and its consumer with normal, empty and unavailable upstream data where practical.
