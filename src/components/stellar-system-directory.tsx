"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Search, Star } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";

type Props = {
  planets: Exoplanet[];
  language: Language;
  onSelect: (planet: Exoplanet) => void;
};

type StellarSystem = {
  hostname: string;
  planets: Exoplanet[];
  distance?: number;
  reportedPlanetCount?: number;
  starCount?: number;
  spectralType?: string;
};

const PAGE_SIZE = 24;

const copy = {
  en: {
    kicker: "Beyond individual worlds",
    title: "Explore stellar systems",
    intro: "Discover the stars behind the planets. Worlds from the loaded NASA catalogue are grouped by their host star, making it easier to explore complete planetary neighbourhoods.",
    systems: "stellar systems",
    worlds: "catalogue worlds",
    search: "Search host stars or planets…",
    nearest: "Nearest first",
    most: "Most catalogue worlds",
    alphabetical: "A–Z",
    distance: "Distance",
    unknownDistance: "Distance not reported",
    reported: "NASA reports",
    planets: "planets in this system",
    visible: "shown in this catalogue view",
    open: "Explore a planet",
    showAll: "Show all",
    hideExtra: "Show fewer",
    showMore: "Show more systems",
    showing: "Showing",
    of: "of",
    noResults: "No stellar systems found",
    noResultsHint: "Try another star or planet name.",
    note: "The directory includes only systems represented in the currently loaded catalogue. “Shown here” counts loaded confirmed planets; NASA’s reported system total may be larger. Distances are archive values, not 3D map coordinates.",
    spectral: "Spectral type unavailable",
    multiple: "Multiple-star system",
    planetary: "Planetary system",
  },
  pt: {
    kicker: "Para além de cada mundo",
    title: "Explorar sistemas estelares",
    intro: "Descobre as estrelas por detrás dos planetas. Os mundos do catálogo NASA carregado são agrupados pela respetiva estrela hospedeira, facilitando a exploração de cada sistema planetário.",
    systems: "sistemas estelares",
    worlds: "mundos no catálogo",
    search: "Pesquisar estrelas ou planetas…",
    nearest: "Mais próximos",
    most: "Mais planetas no catálogo",
    alphabetical: "A–Z",
    distance: "Distância",
    unknownDistance: "Distância não indicada",
    reported: "NASA indica",
    planets: "planetas neste sistema",
    visible: "apresentados nesta vista do catálogo",
    open: "Explorar um planeta",
    showAll: "Mostrar todos",
    hideExtra: "Mostrar menos",
    showMore: "Mostrar mais sistemas",
    showing: "A mostrar",
    of: "de",
    noResults: "Não foram encontrados sistemas estelares",
    noResultsHint: "Experimenta outro nome de estrela ou planeta.",
    note: "O diretório inclui apenas sistemas representados no catálogo atualmente carregado. “Apresentados aqui” conta os exoplanetas confirmados carregados; o total indicado pela NASA pode ser superior. As distâncias são valores do arquivo, não coordenadas de um mapa 3D.",
    spectral: "Tipo espectral indisponível",
    multiple: "Sistema de estrelas múltiplas",
    planetary: "Sistema planetário",
  },
} as const;

export default function StellarSystemDirectory({ planets, language, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"nearest" | "most" | "az">("nearest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandedSystem, setExpandedSystem] = useState<string | null>(null);
  const t = copy[language];

  const systems = useMemo(() => {
    const grouped = new Map<string, StellarSystem>();
    for (const planet of planets) {
      const hostname = planet.hostname?.trim();
      if (!hostname) continue;
      const current = grouped.get(hostname);
      if (current) {
        current.planets.push(planet);
        if (current.distance == null && typeof planet.sy_dist === "number") current.distance = planet.sy_dist;
        if (current.reportedPlanetCount == null && typeof planet.sy_pnum === "number") current.reportedPlanetCount = planet.sy_pnum;
        if (current.starCount == null && typeof planet.sy_snum === "number") current.starCount = planet.sy_snum;
        if (!current.spectralType && planet.st_spectype) current.spectralType = planet.st_spectype;
      } else {
        grouped.set(hostname, {
          hostname,
          planets: [planet],
          distance: typeof planet.sy_dist === "number" ? planet.sy_dist : undefined,
          reportedPlanetCount: typeof planet.sy_pnum === "number" ? planet.sy_pnum : undefined,
          starCount: typeof planet.sy_snum === "number" ? planet.sy_snum : undefined,
          spectralType: planet.st_spectype,
        });
      }
    }
    const normalized = query.trim().toLocaleLowerCase();
    const filtered = [...grouped.values()].filter((system) =>
      !normalized ||
      system.hostname.toLocaleLowerCase().includes(normalized) ||
      system.planets.some((planet) => planet.pl_name.toLocaleLowerCase().includes(normalized)),
    );
    return filtered.sort((a, b) => {
      if (sort === "most") return b.planets.length - a.planets.length || a.hostname.localeCompare(b.hostname);
      if (sort === "az") return a.hostname.localeCompare(b.hostname);
      return (a.distance ?? Number.POSITIVE_INFINITY) - (b.distance ?? Number.POSITIVE_INFINITY);
    });
  }, [planets, query, sort]);

  const worldCount = useMemo(() => {
    const names = new Set<string>();
    for (const planet of planets) if (planet.hostname) names.add(planet.pl_name);
    return names.size;
  }, [planets]);

  const visibleSystems = systems.slice(0, visibleCount);
  const hasMore = visibleCount < systems.length;

  return (
    <section className="stellar-directory" aria-labelledby="stellar-directory-title">
      <div className="stellar-directory-heading">
        <div className="section-kicker"><Star size={14} /> {t.kicker}</div>
        <h2 className="section-title" id="stellar-directory-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>

      <div className="stellar-directory-toolbar">
        <div className="stellar-directory-counts" aria-live="polite">
          <strong>{systems.length.toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</strong><span>{t.systems}</span>
          <i />
          <strong>{worldCount.toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</strong><span>{t.worlds}</span>
        </div>
        <label className="stellar-directory-search">
          <Search size={15} />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(PAGE_SIZE); setExpandedSystem(null); }} placeholder={t.search} aria-label={t.search} />
        </label>
        <label className="stellar-directory-sort">
          <span>{language === "pt" ? "Ordenar" : "Sort"}</span>
          <select value={sort} onChange={(event) => { setSort(event.target.value as typeof sort); setVisibleCount(PAGE_SIZE); setExpandedSystem(null); }}>
            <option value="nearest">{t.nearest}</option>
            <option value="most">{t.most}</option>
            <option value="az">{t.alphabetical}</option>
          </select>
        </label>
      </div>

      <div className="stellar-directory-result-count" aria-live="polite">
        {t.showing} {visibleSystems.length.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} {t.of} {systems.length.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} {t.systems}
      </div>

      {systems.length ? (
        <div className="stellar-directory-grid">
          {visibleSystems.map((system) => {
            const expanded = expandedSystem === system.hostname;
            const listedPlanets = expanded ? system.planets : system.planets.slice(0, 4);
            return (
              <article className="stellar-system-card" key={system.hostname}>
                <div className="stellar-system-card-top">
                  <span className="stellar-system-star"><Star size={17} /></span>
                  <span className="stellar-system-index">{system.starCount && system.starCount > 1 ? t.multiple : t.planetary}</span>
                </div>
                <h3>{system.hostname}</h3>
                <p className="stellar-system-type">{system.spectralType || t.spectral}</p>
                <div className="stellar-system-stats">
                  <div><span>{t.distance}</span><strong>{system.distance != null ? `${system.distance.toFixed(2)} pc` : t.unknownDistance}</strong></div>
                  <div><span>{t.reported}</span><strong>{system.reportedPlanetCount ?? "—"} <small>{t.planets}</small></strong></div>
                </div>
                <div className="stellar-system-worlds">
                  <span>{system.planets.length} {t.visible}</span>
                  <div>
                    {listedPlanets.map((planet) => (
                      <button type="button" key={planet.pl_name} onClick={() => onSelect(planet)} title={planet.pl_name}>
                        {planet.pl_name}<ArrowUpRight size={11} />
                      </button>
                    ))}
                  </div>
                  {system.planets.length > 4 && (
                    <button className="stellar-system-expand" type="button" aria-expanded={expanded}
                      onClick={() => setExpandedSystem(expanded ? null : system.hostname)}>
                      {expanded ? t.hideExtra : `${t.showAll} ${system.planets.length}`}
                      <ChevronDown size={13} className={expanded ? "is-expanded" : ""} />
                    </button>
                  )}
                </div>
                <button className="stellar-system-open" type="button" onClick={() => onSelect(system.planets[0])}>
                  {t.open} <ArrowUpRight size={13} />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="stellar-directory-empty"><strong>{t.noResults}</strong><span>{t.noResultsHint}</span></div>
      )}

      {hasMore && (
        <div className="stellar-directory-more">
          <button type="button" onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, systems.length))}>
            {t.showMore} <ChevronDown size={15} />
          </button>
        </div>
      )}

      <p className="stellar-directory-note">{t.note}</p>
    </section>
  );
}
