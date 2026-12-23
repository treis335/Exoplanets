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
  pl_trandep?: number;
  pl_trandur?: number;
  pl_rvamp?: number;
  pl_tranflag?: number;
  pl_rvflag?: number;
  pl_bmassprov?: string;
  sy_dist?: number;
  ra?: number;
  dec?: number;
  sy_snum?: number;
  sy_pnum?: number;
  st_teff?: number;
  st_rad?: number;
  st_spectype?: string;
};

export type PlanetPublication = {
  pl_name: string;
  hostname?: string;
  default_flag?: number;
  pl_refname?: string;
  pl_pubdate?: string;
  releasedate?: string;
  disc_refname?: string;
  disc_pubdate?: string;
  discoverymethod?: string;
  disc_year?: number;
  disc_facility?: string;
  disc_telescope?: string;
  disc_instrument?: string;
  pl_orbper?: number;
  pl_rade?: number;
  pl_bmasse?: number;
  pl_orbsmax?: number;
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
