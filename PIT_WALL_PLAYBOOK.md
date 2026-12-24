# The Pit Wall | Two hosts, one race decision

This is the product and publishing plan for the two maintainers. It covers what viewers should experience on pit-wall-three.vercel.app and how we use the same evidence on YouTube, Instagram, TikTok, X and Threads. README.md covers the running application, CONTRIBUTING.md covers changes, and AGENTS.md governs implementation. The milestones below are proposals until the corresponding code and checks exist.

## 1. The promise

**Two friends debate a Grand Prix. You make the call, then check the timing yourself.**

A fan arrives with a feeling about a decision. Give them the information they could have seen at the time, ask what they would have done, then show the evidence and let them disagree with us. The best entry point is a disputed moment, not a dashboard tour. A personal driver recap is the reason to come back between episodes.

| Role | Contribution | Editorial standard |
| --- | --- | --- |
| The Strategist | Explain the tradeoff, why the pit window mattered, what a team stood to gain | Name the alternative and the uncertainty at the decision point |
| The Reality Check | Capture the frustration, punchline or surprise and test it against the clock | Name the actual consequence and avoid claiming a team caused every second of a gap |
| Both | Use one timeline and one source of truth | Show the strongest evidence against your own take, and correct mistakes in public |
| Viewer | Choose, inspect, challenge and share | No account or profile required to see the evidence |

The personalities are a format, not a requirement to disagree. No invented radio quotes, invented team motives or predictions presented as measured outcomes. Commentary is attributed to the author only after review. A chart proves an observation, not the result of an unrun strategy.

## 2. A weekend in practice

The Seattle and Australia time zones are a production advantage. Plan coverage using the actual session start and both hosts' IANA time zones. Store UTC timestamps, display local time for the viewer, and check daylight saving changes before scheduling. Australia has several time zones. Use the host's actual city rather than a fixed offset.

- **Solo coverage candidates** - include Bahrain, Saudi Arabia, Miami, Canada, Portugal, Great Britain, Sao Paulo and Qatar. The awake host records the decision lap, driver numbers, the question and a first reaction. The other host reviews the evidence after the session.
- **Joint coverage candidates** - include Australia, Japan, China and Las Vegas. Record the disagreement together, then review the numbers before publishing. These are planning preferences, not guaranteed availability.
- **Before the weekend** - choose one rivalry and one strategic question. Check the published calendar and whether data from the same circuit is comparable.
- **During the race** - save a timestamp and lap. A live reaction can be provisional. Do not imply an official result, a verified interval or a complete feed before it exists.
- **After the race** - match the race session, inspect the relevant laps, verify the pit record and compare the first clean laps after both stops. Flag safety cars, wet conditions, penalties, traffic or missing samples when relevant. Record the interpretations independently.
- **Midweek** - turn a good audience challenge into a follow-up. Link the original evidence and publish a correction if the conclusion changes. During the offseason, revisit moments from the archive.

### One moment, multiple formats

| Surface | Format | Action |
| --- | --- | --- |
| Website | Public decision page with a question, evidence and outcome | Make the call and inspect the timing |
| X / Threads | Immediate reaction, then a follow-up with the verified chart | Open the same moment |
| Reels / Shorts / TikTok | Two separate 45-second edits using the same timing window | Choose before seeing the outcome |
| YouTube | Joint breakdown with pauses at the decision and the next comparable lap | Challenge the argument with the data |
| Dashboard | Favorite-driver context and a path to relevant moments | Return for the next race |

For short clips, use the first 3 seconds for the dilemma, 3 to 15 for context, 15 to 35 for the chart and 35 to 45 for the verdict and link. Show the round, lap and units on screen. Use captions. Create original graphics from data that we have permission to display. Do not rely on copied TV footage, radio audio, photos or music for the format.

## 3. Public experience

The first page is a single decision at **/moments/silverstone-2024-lap-38**. The viewer gets the 2024 British GP through the end of lap 38, chooses whether Norris should stop, and then sees what happened. Use the actual stop records for Hamilton and Norris, the timing at comparable lap starts, and the official finish. Keep the answer out of the preview title and description.

1. Land directly from a clip. No name, login, league or live feed required. Show the circuit, race, lap, drivers, tyre phase and gap with a clear sign convention.
2. Ask a specific question with two choices. Allow a direct reveal for people who only want the evidence. Do not ask for an account or collect a public vote.
3. Reveal the stops, measured gap change and final result. Show commentary separately from measurements. Explain whether a point is an observation, a derived value or a judgment.
4. Offer an accessible chart with a numerical equivalent, source links and a copy/share action. A shared URL starts at the original decision without exposing a profile or the sender's choice.
5. Offer a return path to the rest of Pit Wall. Make the next decision easy to find from the dashboard and the public entry screen.

**Launch copy**

> "Hamilton boxed. Would you have called Norris in too? Make the call before you see the timing."

### Personalization after the first decision

Keep the existing profile local and preserve old saved profiles. Use the favorite driver to prioritize relevant moments, allow an optional rival, and keep a local list of watched or saved moments. Do not switch a user's driver when they open someone else's link. A spectator can explore a driver before choosing whether to save it.

Build driver recaps around a real race rather than a generic stats card. Before the race, show the next local session, the last visit to the circuit and the championship gap. After qualifying, distinguish position from the actual grid. After the race, show start, finish, points and the change in the standings when both snapshots exist. For non-finishers show status and completed laps. Offer a personal calendar export filtered to chosen sessions. Accounts and cross-device sync are later decisions.

## 4. Data architecture

### Sources and boundaries

- The pinned F1DB archive is authoritative for completed seasons in Pit Wall. Resolve race by season and round and driver by archived identity. The same driver can have a different number in another season. Do not use today's roster to identify an old car.
- Match OpenF1 by season, race date, session type and unique session key using the existing session matching rules. Reject ambiguous matches. Check meeting key, session key, driver number, lap and timestamp before joining observations.
- The existing replay serves positions and race-control notices. A position change is not a time gap. Keep the replay contract and on-demand map intact. An editorial moment can use a small checked snapshot instead of loading an entire replay.
- The server-side provider boundary in src/lib/upstream.ts limits hosts, payload size, redirects and timeouts. Keep tokens on the server. No arbitrary provider URLs, client-side credentials or requests per chart point.
- Use OpenF1 laps, pit, stints and intervals for historical analysis. Retain the relevant timestamps and units. A lane duration includes travel through the pit lane and is not stationary service time. An interval to the car ahead is not necessarily the gap to the named rival.
- Source references include the exact event, driver numbers, lap range, provider and revision. Confirm distribution rights for each source before using it in a public video or commercial product.

### Decision record

| Field | Contract |
| --- | --- |
| slug | Stable, lowercase, URL-safe identifier chosen by a maintainer |
| event | Season, round, race date, session key and meeting key |
| participants | Archived driver IDs, session car numbers, display names and team colors |
| decision | Lap, cutoff, question, two choices and visible pre-decision facts |
| observations | Ordered, bounded samples with units and source timestamps. Missing remains missing |
| outcome | Published pit laps, compound changes, observed gap and final classification |
| commentary | Two reviewed interpretations with attribution and optional correction notes |
| provenance | Source URLs, calculation rule, revision and verification date |

For the first release, store a short reviewed sample in the repo and render the public page at build time. Do not publish a speculative analysis automatically. Keep the full telemetry response out of the client bundle. Unknown moment slugs should return 404. A later importer can generate the same record from validated data, with a review step before publication.

### Gap definition

Use the difference between recorded lap-start timestamps for the two drivers at the same lap number. For the Silverstone example, subtract Hamilton's timestamp from Norris's. Negative means Norris crossed first, positive means Hamilton crossed first. Compute in integer milliseconds and display seconds to three decimal places. This is a difference at the recorded lap boundary, not an instantaneous interval at every point on the track.

Only use pairs from the same session and lap. Do not fill a missing lap, connect across a missing segment, infer a pit stop from a slow lap or interpret a temporary pit-cycle gap as the net outcome. Label the pit cycle and compare the first boundary after both stops separately. Keep the pre-decision panel free of later facts. An alternative outcome is a hypothesis unless a separate model clearly states assumptions, error bounds and limitations.

### Publishing workflow

1. Record a candidate and the cutoff. Verify results in the archive and check the raw measurements against the provider.
2. Build the short record. Reject duplicates, non-finite times, reversed samples, invalid identities and conflicting sessions.
3. Check the chart against the numerical table and verify the sign, lap convention and units. Do a second review of the claim and source references.
4. Publish one canonical URL. Give each edit a separate campaign label so traffic can be compared without changing the content. Keep social-preview metadata free of spoilers.
5. Preserve the URL through corrections. Update the revision and note the change. Remove an unsafe or unsupported claim rather than quietly rewriting the history.

## 5. Measurement and operations

A visit to a recap and a decision interaction are different signals. Start with a measurable question: **Of the browsers that made a call, how many return during the next race weekend?** Compare the two hosts only on the same moment, and separate paid from organic distribution.

| Event | When to record | Allowed detail |
| --- | --- | --- |
| moment_view | First visible render | Moment ID, channel and creator variant |
| decision_made | First explicit choice | Moment ID and choice |
| outcome_view | First reveal | Moment ID and whether choice was skipped |
| evidence_opened | Viewer inspects a data point or table | Moment ID and view type |
| share_completed | Copy succeeds or native share resolves | Moment ID and method |
| return_weekend | A previously activated browser visits during the next published weekend | Weekend ID and activation cohort |

Use a small allowlist for source, campaign and creator. No personal names, email, invitation fragments, raw search strings or private league identifiers. Use a consent-aware first-party identifier with an expiry only if needed for cross-weekend measurement. Do not fingerprint visitors. A successful share action is not proof of a recipient visit. Use separate aggregate referral counts for that.

- **Acquisition** - Compare distinct campaign visits and completion rates by creator and platform. Avoid ranking a format by impressions alone.
- **Activation** - Decisions divided by unique moment viewers. Track direct reveals separately.
- **Depth** - Evidence inspections divided by outcome views. Check for mobile drop-off.
- **Distribution** - Successful share actions per activated browser and new visits from shared links.
- **Retention** - Activated browsers returning in the next scheduled race window divided by the original cohort. Report only after the window closes.
- **Initial hypotheses** - 50% activation, 10% sharing and 25% next-weekend return. These are targets to test, not existing performance or benchmarks.

Enable Vercel Web Analytics and Speed Insights, then verify events on the production deployment. Verify plan support before relying on custom events or campaign filters. Vercel's anonymous sessions alone do not measure cross-weekend retention. Keep the first version usable without analytics. Add error and budget alerts for production, and check that high-traffic entry pages are cacheable. Monitor status codes and payload completeness, since a successful response can still contain unavailable data.

### Release checks

- Open the public URL in a fresh browser without onboarding and in an existing profile without changing saved preferences.
- Verify the outcome only appears after an action. Test both choices, skipped choice, share cancellation, clipboard fallback and unknown slug.
- Check phone widths from 320 pixels, desktop, touch, keyboard, reduced motion and both themes. Keep readable text and labels available without hover.
- Validate historical rows, missing data, ties, non-finishers, changed team identities and session mismatches. Check that a provider outage cannot break a static published moment.
- Run lint, unit tests, the production build, dependency audit and browser suite. Inspect the actual production URL and preview metadata before posting.
- Run a bounded load test against a controlled preview environment before a campaign. Review CDN hits, function latency, external requests and costs.

## 6. Delivery order

| Priority | Deliverable | Exit condition |
| --- | --- | --- |
| P0 | Public Silverstone decision with static evidence, accessible chart, share link and dashboard entry | A visitor can make a call and inspect the result without credentials |
| P0 | Social cards and launch monitoring | A link renders the right preview and a test visit appears in the intended analytics view |
| P1 | Reviewed import workflow and a second moment | Two hosts can validate and publish another race without duplicating UI logic |
| P1 | Creator cuts, favorites, rival and post-race recap | A returning fan can discover an analysis related to their driver |
| P2 | Viewer suggestions and moderation | Input is rate limited, private until approved and protected against spam |
| P2 | Optional reminders and cross-device profiles | Explicit opt-in, deletion and expiry flows work |

The first release is successful when an unfamiliar viewer can understand the decision, make a choice, explain what the data shows and send a friend to the same moment. Keep live coverage and prediction leagues independent of this path.
