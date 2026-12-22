export type CatalogSourceStatus = "available" | "planned";

export type CatalogSource = {
  id: string;
  name: string;
  description: string;
  status: CatalogSourceStatus;
  dataTypes: string[];
  url: string;
};

export type Exoplanet = {
  pl_name: string;
  hostname?: string;
  discoverymethod?: string;
  disc_year?: number;
  disc_facility?: string;
  pl_rade?: number;
  pl_bmasse?: number;
  pl_dens?: number;
  pl_orbper?: number;
  pl_orbsmax?: number;
  pl_insol?: number;
  pl_eqt?: number;
  sy_dist?: number;
  sy_snum?: number;
  sy_pnum?: number;
  st_teff?: number;
  st_spectype?: string;
  pl_refname?: string;
};

export type ExoplanetPage = {
  source: string;
  retrievedAt: string;
  page: number;
  pageSize: number;
  count: number;
  hasMore: boolean;
  planets: Exoplanet[];
};
