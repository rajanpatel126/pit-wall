# Pit Wall tasks

## Priority order

- [x] Show the full circuit photo when a weekend is selected from the calendar. Preserve the natural aspect ratio and credit. Verified at 390 and 1366 pixels on production.

1. [x] Sort My calls by season and round, oldest first.
2. [x] Review every Grand Prix from 2023 onward and publish one decision per race worth debating.
3. [x] Show the leader’s lap, total laps, Final lap and Chequered flag in Race Replay.
4. [x] Use consistent three-letter driver codes and historical team colors on the timing tower and circuit map.
5. [x] Add an Interval / Gap to leader toggle to the replay timing tower.
6. [x] Show gaps to the winner in Full classification across the historical archive.

## 1. Sort My calls

- [x] In `src/app/moments/page.tsx`, sort a copy by ascending season, numeric round and lap. Keep the weekly feature, existing links and saved answers stable.
- [x] Verify numeric round ordering with the expanded library and both filters.

## 2. Expand the decision library

- [x] Compare `src/lib/race-moments.ts` with the archived calendar. Start with 2023 and work forward. Track reviewed races and skip those without a meaningful choice.
- [x] Preserve all 18 published decisions and their slugs. Check the race, session, participants, lap starts, stops, tyre stints and relevant race-control messages before publishing.
- [x] Give each new question two plausible choices, a spoiler-free preview, the recorded outcome and both perspectives. Test the friend challenge and full replay at the decision lap.

### Calendar review

Reviewed all 93 archived Grands Prix in 2023–2026 against the race session, tyre stints, lap starts, stops and race control. Published 59 distinct decisions, including 41 new ones. For the first six 2023 races, tyre changes come from the recorded stints without pit-lane durations.

| Season | Published | Rounds left out |
| --- | ---: | --- |
| 2023 | 20 | 9, 19 |
| 2024 | 17 | 4, 8, 15, 18, 19, 20, 23 |
| 2025 | 14 | 2, 6, 9, 13, 15, 17, 18, 20, 21, 24 |
| 2026 | 8 | 1, 2, 3, 5, 6, 8, 12, 13, 15, 16, 17, 18, 19, 20, 21 |

Omitted routine stops that would repeat an existing question, comparisons obscured by race suspensions and cases with contradictory pit or stint data. A skipped round can still support a different question after further review.

## 3. Show race progress and finish

- [x] Extend `src/app/api/replay/route.ts` and `src/lib/replay.ts` with validated lap crossings and flag events from the matched OpenF1 race session. Reuse the existing lap request for retirement timing.
- [x] In `src/components/dashboard/replay/RaceReplay.tsx`, show the leader’s current lap and actual race distance next to the clock. Use the winner’s completed laps for shortened races.
- [x] Show Final lap when the leader starts the last lap and Chequered flag at the recorded flag event. Keep the finish visible through the remaining recorded updates. Handle red flags, early finishes and missing events without guessing.
- [x] Verify playback, seeking, restart and the decision-lap jump in both replay entry points.

## 4. Resolve driver identities and colors

- [x] Match car numbers within the selected race. Use the archived classification to fill missing OpenF1 names, three-letter codes and constructor IDs. Reuse `src/lib/teams.ts` aliases and colors.
- [x] Feed the same driver metadata to the tower, map markers and driver selector in `ReplayTrack.tsx`. Check substitute drivers, historical teams and missing provider metadata in both themes.

## 5. Add timing tower gaps

- [x] Read [OpenF1 intervals](https://openf1.org/docs/#intervals) for the matched session. Validate and bound the payload. Keep playback usable if intervals are unavailable.
- [x] Show the latest sample at or before the replay cursor. Interval compares with the car ahead. Gap to leader compares with P1. Preserve lap deficits and distinguish missing samples from zero.
- [x] Test position changes, stale samples, retirements, rewinds and narrow phone layouts.

## 6. Add finishing gaps

- [x] In `src/components/dashboard/last-race/RaceClassification.tsx`, keep the winner’s elapsed time and show each same-lap finisher’s difference from the winner using `Time.millis`. Preserve lap deficits, retirement reasons and disqualifications.
- [x] Check shared classification callers, including individual race pages. Leave unknown values blank. Verify historical ties, lapped finishers and missing lap or grid values.

The pinned F1DB archive covers 1,172 Grands Prix from 1950 through 2026. Every winner and every classified driver recorded on the winner’s lap has a time. Among classified entries, 101 lack a lap count and 291 lack a grid position.

## Release checks

The photo, sorting, replay and classification changes shipped in `917cbc6`. The OpenF1 rate-limit fix shipped in `483e23f`. Both passed CI. Production replay checks covered Singapore 2023, Silverstone 2024, Qatar 2025 and Abu Dhabi 2026.

- [x] Follow `AGENTS.md` and `CONTRIBUTING.md`. Run lint, unit tests, build, the high-severity audit and browser tests. Verify desktop and mobile in both themes.
