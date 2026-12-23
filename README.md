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
- `GET /api/exoplanet-eu` reads the official Exoplanet.eu CSV catalogue and preserves the original record fields.
- `GET /api/science-workbench` runs structured physical filters against NASA TAP / PSCompPars and returns up to 2,000 matching records.
- NASA and Exoplanet.eu remain independent catalogues. Their inclusion criteria, statuses, parameter conventions and values are not silently reconciled.
- Both connected sources are listed in the in-app data-source registry.

## Scientific analysis workspace

The analysis workspace supports mass, orbital-period and equilibrium-temperature ranges, plus discovery-method filtering. It presents a mass–radius scatter plot and a log-scale orbital-period / semi-major-axis plot. Filtered results can be exported as CSV or JSON with source and retrieval metadata.

The NASA query is generated server-side from validated numeric inputs and a constrained discovery-method value. It is restricted to records with `pl_controv_flag = 0` and capped at 2,000 rows per request. A result at the cap is marked as potentially truncated; narrow the filters for a more complete sample.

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
