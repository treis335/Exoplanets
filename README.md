# EXOPLANETS

An immersive exoplanet exploration experience powered by real data from the NASA Exoplanet Archive.

## Stack
- Next.js App Router + TypeScript
- React Three Fiber / Three.js
- NASA Exoplanet Archive TAP API (PSCompPars)
- Tailwind CSS v4

## Development
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scientific data
The server route `/api/exoplanets` queries the NASA Exoplanet Archive TAP service. Data is cached for 12 hours. The catalogue currently requests a compact set of the latest 120 default planetary solutions.

Source: https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html

The featured planet artwork is illustrative, not an actual photograph. Planetary measurements are sourced from the archive and missing measurements are shown as unavailable.
