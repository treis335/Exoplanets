# Internal astronomy library

Generated from official catalogues by `scripts/sync-catalogue.mjs`.

- `nasa-pscomppars.json`: NASA Exoplanet Archive PSCompPars snapshot.
- `exoplanet-eu.json`: independent Exoplanet.eu snapshot, preserving all original source columns and raw cell values.
- `manifest.json`: source URLs, retrieval timestamps, record/column counts and SHA-256 checksums.

The catalogues intentionally remain separate. Values, statuses, inclusion rules and references are not silently merged.

Refresh with `npm run catalogue:sync` or the GitHub Actions workflow **Sync astronomy library**.
