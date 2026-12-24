# Completed Formula 1 season archive

The compressed season files are derived from [F1DB v2026.23.0](https://github.com/f1db/f1db/releases/tag/v2026.23.0), published on December 6, 2026. Formula 1 racing data is attributed to the F1DB contributors and licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Pit Wall adapts the original records into its existing schedule, standings and race result contracts, maps known circuit and constructor IDs, and retains a distinct identity for historical drivers. The import excludes unrelated data such as driver birth dates and personal details.

The files include all completed seasons from 1950 through 2026. They contain historical schedules, championship standings, race and sprint classifications, qualifying classifications and recorded session times, recorded fastest laps, and career totals as of the source release. Unreported times, lap counts and awarded points stay absent. Progression sums recorded points awards and shows the published championship totals separately. OpenF1 weather, stints and replay remain separate services.

## Refreshing the archive

Select a pinned F1DB release containing a completed season. Download its `f1db-json-splitted.zip` and verify its SHA-256 against the release's `checksums_sha256.txt`. The current digest is recorded in `source.json`. Extract the verified archive outside the repository. Update the release tag, timestamp, digest, last completed year and expected final round count in `scripts/import-history.mjs`, and refresh the matching [circuit geometry](../../public/circuit-layouts/README.md) from the same release, then run:

```sh
node scripts/import-history.mjs /path/to/extracted-release
npm test
npm run build
```

Review the generated source metadata and the regression test totals against the source release. Check the relevant `.next/server/app/api/*/route.js.nft.json` traces for the compressed archive files in the production build. Update the archive regression expectations when adding a completed season. Commit the generated season files and source metadata together with the importer changes.
