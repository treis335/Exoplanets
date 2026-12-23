import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Exoplanet } from "@/lib/catalog/types";

export type DiscoveryRecord = {
  planetName: string;
  hostName: string | null;
  discoverymethod: string | null;
  equilibriumTemperature: number | null;
  distancePc: number | null;
  systemPlanetCount: number | null;
  radiusEarth: number | null;
  massEarth: number | null;
  orbitalPeriodDays: number | null;
  archivedAt: string;
  source: "NASA PSCompPars local snapshot";
};

type ExpeditionState = {
  discoveries: DiscoveryRecord[];
  recordDiscovery: (planet: Exoplanet) => void;
};

export const useExpeditionStore = create<ExpeditionState>()(
  persist(
    (set) => ({
      discoveries: [],
      recordDiscovery: (planet) => set((state) => {
        if (state.discoveries.some((item) => item.planetName === planet.pl_name)) return state;
        const finite = (value: number | undefined) => typeof value === "number" && Number.isFinite(value) ? value : null;
        return {
          discoveries: [{
            planetName: planet.pl_name,
            hostName: planet.hostname ?? null,
            discoverymethod: planet.discoverymethod ?? null,
            equilibriumTemperature: finite(planet.pl_eqt),
            distancePc: finite(planet.sy_dist),
            systemPlanetCount: finite(planet.sy_pnum),
            radiusEarth: finite(planet.pl_rade),
            massEarth: finite(planet.pl_bmasse),
            orbitalPeriodDays: finite(planet.pl_orbper),
            archivedAt: new Date().toISOString(),
            source: "NASA PSCompPars local snapshot",
          }, ...state.discoveries],
        };
      }),
    }),
    {
      name: "exo-science-archive-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ discoveries: state.discoveries }),
    },
  ),
);
