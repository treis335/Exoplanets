import type { CatalogSource } from "./types";

/**
 * Central registry for scientific data providers.
 * New providers can be added here and implemented behind the same catalog API
 * without coupling the interface to a specific archive.
 */
export const CATALOG_SOURCES: CatalogSource[] = [
  {
    id: "nasa-exoplanet-archive",
    name: "NASA Exoplanet Archive",
    description: "Confirmed exoplanets and published system parameters.",
    status: "available",
    dataTypes: ["Exoplanets", "Host stars", "Orbital parameters"],
    url: "https://exoplanetarchive.ipac.caltech.edu/",
  },
  {
    id: "esa-gaia",
    name: "ESA Gaia",
    description: "Astrometry, stellar positions, distances and stellar properties.",
    status: "planned",
    dataTypes: ["Stars", "Astrometry", "Distances"],
    url: "https://www.cosmos.esa.int/gaia",
  },
  {
    id: "nasa-tess-mast",
    name: "NASA TESS / MAST",
    description: "Mission observations and light-curve products.",
    status: "planned",
    dataTypes: ["Observations", "Light curves", "Candidate follow-up"],
    url: "https://mast.stsci.edu/",
  },
  {
    id: "simbad",
    name: "SIMBAD",
    description: "Cross-identifications and astronomical object references.",
    status: "planned",
    dataTypes: ["Object identifiers", "References", "Object types"],
    url: "https://simbad.cds.unistra.fr/",
  },
];
