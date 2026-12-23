import type { CatalogSource } from "./types";

/**
 * Central registry for scientific data providers.
 * Provider availability reflects live integrations, not merely planned sources.
 */
export const CATALOG_SOURCES: CatalogSource[] = [
  {
    id: "nasa-exoplanet-archive",
    name: "NASA Exoplanet Archive",
    description: "Confirmed exoplanets and published system parameters through TAP / PSCompPars.",
    status: "available",
    dataTypes: ["Exoplanets", "Host stars", "Orbital parameters", "ADQL analysis"],
    url: "https://exoplanetarchive.ipac.caltech.edu/",
  },
  {
    id: "exoplanet-eu",
    name: "The Extrasolar Planets Encyclopaedia",
    description: "Independent exoplanet catalogue with its own inclusion criteria, statuses and original published values.",
    status: "available",
    dataTypes: ["Exoplanets", "Candidates", "Published parameters", "Uncertainties"],
    url: "https://exoplanet.eu/catalog/",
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
