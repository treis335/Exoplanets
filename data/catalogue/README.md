# Internal astronomy library

Generated from official catalogues by `scripts/sync-catalogue.mjs`.

- `nasa-pscomppars.json.gz`: NASA PSCompPars composite snapshot, one best-available parameter row per confirmed planet.
- `nasa-ps.json.gz`: NASA Planetary Systems snapshot, retaining per-publication parameter rows and discovery references.
- `exoplanet-eu.json.gz`: independent Exoplanet.eu snapshot, preserving all original source columns and raw cell values.
- `manifest.json`: source URLs, retrieval timestamps, record/column counts and SHA-256 checksums.

The catalogues intentionally remain separate. Values, statuses, inclusion rules and references are not silently merged. Compressed snapshots are decompressed server-side by the API.

Refresh with `npm run catalogue:sync` or the GitHub Actions workflow **Sync astronomy library**.
