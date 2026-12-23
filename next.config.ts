import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/exoplanets": ["./data/catalogue/**/*"],
    "/api/exoplanet-eu": ["./data/catalogue/**/*"],
    "/api/system": ["./data/catalogue/**/*"],
    "/api/science-workbench": ["./data/catalogue/**/*"],
    "/api/discovery-insights": ["./data/catalogue/**/*"],
    "/api/planet-references": ["./data/catalogue/**/*"],
    "/api/catalog/library": ["./data/catalogue/**/*"],
    "/api/catalog/sources": ["./data/catalogue/**/*"]
  }
};

export default nextConfig;
