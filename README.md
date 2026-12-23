# EXOPLANETS

An immersive, responsive scientific workspace for exploring exoplanets, their host stars and planetary systems.

## Stack

- Next.js App Router + TypeScript
- React Three Fiber / Three.js
- NASA Exoplanet Archive TAP service
- Exoplanet.eu official catalogue export
- Tailwind CSS v4

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Internal astronomy library

The application reads scientific records from versioned snapshots stored in `data/catalogue/`.
Normal browsing does not query external catalogues.

- NASA PSCompPars and Exoplanet.eu are synchronized into separate snapshots.
- Original source columns and values are retained; the two sources are never silently merged.
- Each snapshot records its source, retrieval timestamp, record count and SHA-256 checksum.
- GitHub Actions refreshes the library weekly (Monday 05:17 UTC), on first integration, or manually via **Sync astronomy library**.
- Run `npm run catalogue:sync` to refresh locally.
- `GET /api/catalog/library` exposes library status and provenance.
- `GET /api/exoplanets`, `GET /api/exoplanet-eu` and `GET /api/system` read only from local snapshots.

The Vercel functions include the local catalogue files. Git-triggered Vercel deployments remain disabled.

## Scientific catalogues

- `GET /api/exoplanets` returns confirmed, non-controversial records from NASA `pscomppars`.
- `GET /api/exoplanet-eu` reads the internal Exoplanet.eu snapshot and preserves the original record fields.
- `GET /api/science-workbench` runs structured physical filters against the local NASA PSCompPars snapshot and returns up to 2,000 matching records.
- NASA and Exoplanet.eu remain independent catalogues. Their inclusion criteria, statuses, parameter conventions and values are not silently reconciled.
- `GET /api/discovery-insights` builds discovery statistics locally; `GET /api/planet-references` reads per-publication NASA records from the internal PS snapshot.
- Both connected sources are listed in the in-app data-source registry.

## Scientific analysis workspace

The analysis workspace supports mass, orbital-period and equilibrium-temperature ranges, plus discovery-method filtering. It presents a mass–radius scatter plot and a log-scale orbital-period / semi-major-axis plot. Filtered results can be exported as CSV or JSON with source and retrieval metadata.

The local NASA snapshot is restricted to records with `pl_controv_flag = 0`. Physical filters are applied locally and capped at 2,000 rows per request. A result at the cap is marked as potentially truncated; narrow the filters for a more complete sample.

## Data provenance and scientific integrity

- Every connected catalogue view identifies its source and retrieval time.
- NASA PSCompPars values are not merged with Exoplanet.eu values.
- Exoplanet.eu retains its own status labels and original field values.
- Missing measurements remain unavailable rather than being inferred.
- Equilibrium temperature is a model parameter, not a direct measurement of surface temperature.
- Scatter plots include only records with both required numerical measurements.
- The 3D planet is procedural illustrative artwork, not a scientifically reconstructed surface or photograph.

## Additional providers

ESA Gaia, TESS/MAST and SIMBAD are listed as planned integrations; they are not yet queried by the application. User-uploaded datasets are also a future extension.

## 3D asset library

The game has a reviewed import pipeline for real, locally hosted 3D models from Poly Haven. It imports CC0 glTF/GLB assets into `public/assets/polyhaven/`, verifies published file sizes and MD5 checksums, and records the model page, authors, role and license in `catalog.json`.

Run `npm run assets:import` to import the curated starter set. The importer uses the public Poly Haven API and sends a project-specific User-Agent. It does not require an account, API key, paid credits or a third-party runtime hotlink. Model binaries are generated locally by the import command; they are not checked into this initial pipeline commit. Only assets with verified CC0 provenance may be added. See [ASSET_SOURCES.md](./ASSET_SOURCES.md).
