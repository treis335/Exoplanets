# EXOPLANETS

An immersive, responsive explorer for confirmed exoplanets and the stars they orbit.

## Stack

- Next.js App Router + TypeScript
- React Three Fiber / Three.js
- NASA Exoplanet Archive TAP service
- Tailwind CSS v4

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scientific catalog

- `GET /api/exoplanets` returns confirmed planets from NASA's `pscomppars` table.
- Supports `page`, `pageSize` and `q` query parameters.
- Results are cached for 12 hours.
- The interface supports progressive loading, search and discovery-method filtering.
- Only archive records marked as non-controversial are included in this catalog view.

Example:

```text
/api/exoplanets?page=1&pageSize=48&q=trappist
```

The catalog provider registry lives in `src/lib/catalog/sources.ts`. Shared data contracts live in `src/lib/catalog/types.ts`. To add a provider in a future iteration:

1. Add its metadata to the source registry.
2. Implement a provider adapter that normalizes its records to the shared catalog types.
3. Expose the provider through the catalog API.
4. Add source-specific filters and provenance to the interface.

NASA Exoplanet Archive is currently connected. ESA Gaia, TESS/MAST and SIMBAD are listed as planned integrations; they are not yet queried by the application. User-uploaded datasets are also a future extension, not an active feature.

## Data provenance

Source: https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html

The 3D planet is procedural illustrative artwork, not a scientifically reconstructed surface or a photograph. Published measurements are kept separate from visual scale and appearance; unavailable values should remain unavailable rather than being invented.
