# Historical circuit layout geometry

The JSON files in this directory contain the circuit paths by Jules Roy and F1DB contributors from [F1DB v2026.23.0](https://github.com/f1db/f1db/tree/v2026.23.0/src/assets/circuits/white-outline), commit `a30abd8c89387ed544dcb7cd708b0ff3bd5c3005`. The geometry is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Pit Wall extracts and validates the path and positioning transform from the original SVG, removes the original stroke styles, and renders the geometry using its team colors. All 160 layout IDs used in the completed-season archive match these files.

To refresh the geometry, check out the same pinned F1DB release as `data/history/source.json` and run:

```sh
node scripts/import-circuit-layouts.mjs /path/to/f1db/src/assets/circuits/white-outline
```

Update the importer's expected layout count and this attribution when the release changes. The historical archive tests verify that every recorded circuit layout has a corresponding local geometry file.
