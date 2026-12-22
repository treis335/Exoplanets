"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, Info, Orbit, Star, Telescope } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";
type SystemPlanet = Pick<Exoplanet,
  "pl_name" | "hostname" | "pl_rade" | "pl_orbper" | "pl_orbsmax" |
  "pl_bmasse" | "pl_eqt" | "disc_year" | "st_teff" | "st_rad" |
  "st_spectype" | "sy_dist" | "sy_snum" | "sy_pnum"
>;

type Props = {
  planet: Exoplanet | null;
  language: Language;
  onSelect: (planet: SystemPlanet) => void;
};

const copy = {
  en: {
    kicker: "Inside the system", title: "A planetary neighbourhood",
    intro: "See how the confirmed planets around this star are arranged, and explore the measurements available for each world.",
    star: "Host star", temperature: "Effective temperature", radius: "Stellar radius",
    classification: "Spectral type", distance: "Distance from Earth", planets: "Confirmed planets",
    orbitalMap: "Orbital architecture", inner: "Closer to the star", outer: "Farther from the star",
    noOrbit: "Orbital distance not reported", period: "Orbital period", mass: "Mass", planetRadius: "Radius",
    equilibrium: "Equilibrium temperature", discovered: "Discovery year", select: "Inspect this planet",
    loading: "Mapping this planetary system…", noHost: "Choose a planet with a known host star to map its system.",
    error: "This system could not be loaded from the NASA archive.",
    note: "The orbital lanes are logarithmically spaced for readability, not drawn to scale. Only confirmed planets returned by the NASA archive are shown. Missing values are not estimated.",
    visual: "Illustrative system map", au: "AU", days: "days", earth: "Earth masses", earthR: "Earth radii", kelvin: "K", source: "NASA EXOPLANET ARCHIVE · PSCOMPPARS",
  },
  pt: {
    kicker: "Dentro do sistema", title: "Uma vizinhança planetária",
    intro: "Vê como estão organizados os planetas confirmados em torno desta estrela e explora as medições disponíveis para cada mundo.",
    star: "Estrela hospedeira", temperature: "Temperatura efetiva", radius: "Raio estelar",
    classification: "Tipo espectral", distance: "Distância à Terra", planets: "Planetas confirmados",
    orbitalMap: "Arquitetura orbital", inner: "Mais perto da estrela", outer: "Mais longe da estrela",
    noOrbit: "Distância orbital não indicada", period: "Período orbital", mass: "Massa", planetRadius: "Raio",
    equilibrium: "Temperatura de equilíbrio", discovered: "Ano da descoberta", select: "Inspecionar este planeta",
    loading: "A mapear este sistema planetário…", noHost: "Escolhe um planeta com estrela hospedeira identificada para mapear o sistema.",
    error: "Não foi possível carregar este sistema do arquivo NASA.",
    note: "As órbitas estão espaçadas numa escala logarítmica para facilitar a leitura; não estão à escala. São apresentados apenas planetas confirmados devolvidos pelo arquivo NASA. Os valores em falta não são estimados.",
    visual: "Mapa ilustrativo do sistema", au: "UA", days: "dias", earth: "massas terrestres", earthR: "raios terrestres", kelvin: "K", source: "NASA EXOPLANET ARCHIVE · PSCOMPPARS",
  },
};

function format(value: number | undefined, language: Language, digits = 2) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: digits })
    : "—";
}

export default function SystemAtlas({ planet, language, onSelect }: Props) {
  const t = copy[language];
  const [worlds, setWorlds] = useState<SystemPlanet[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!planet?.hostname) {
      setWorlds([]);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    fetch(`/api/system?host=${encodeURIComponent(planet.hostname)}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error("System request failed");
        return data as { planets?: SystemPlanet[] };
      })
      .then((data) => setWorlds(Array.isArray(data.planets) ? data.planets : []))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [planet?.hostname]);

  const ordered = useMemo(() => [...worlds].sort((a, b) => {
    const left = a.pl_orbsmax;
    const right = b.pl_orbsmax;
    if (left == null && right == null) return a.pl_name.localeCompare(b.pl_name);
    if (left == null) return 1;
    if (right == null) return -1;
    return left - right;
  }), [worlds]);

  const knownOrbits = ordered.filter((item) => typeof item.pl_orbsmax === "number" && item.pl_orbsmax > 0);
  const minOrbit = knownOrbits[0]?.pl_orbsmax ?? 0.01;
  const maxOrbit = knownOrbits[knownOrbits.length - 1]?.pl_orbsmax ?? minOrbit;
  const star = ordered[0] ?? planet;

  return (
    <section className="system-atlas" aria-labelledby="system-atlas-title">
      <div className="system-atlas-heading">
        <div className="section-kicker"><Orbit size={14} /> {t.kicker}</div>
        <h2 className="section-title" id="system-atlas-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>
      {!planet?.hostname ? <div className="system-atlas-state">{t.noHost}</div>
        : loading ? <div className="system-atlas-state">{t.loading}</div>
        : failed ? <div className="system-atlas-state" role="alert">{t.error}</div>
        : <>
          <div className="system-star-card">
            <div className="system-star-symbol"><Star size={23} /></div>
            <div className="system-star-main">
              <span>{t.star}</span><strong>{planet.hostname}</strong>
              <small>{star?.st_spectype || t.classification + ": —"}</small>
            </div>
            <div className="system-star-stat"><span>{t.temperature}</span><strong>{format(star?.st_teff, language, 0)} <small>K</small></strong></div>
            <div className="system-star-stat"><span>{t.radius}</span><strong>{format(star?.st_rad, language)} <small>R☉</small></strong></div>
            <div className="system-star-stat"><span>{t.distance}</span><strong>{format(star?.sy_dist, language, 1)} <small>pc</small></strong></div>
            <div className="system-star-stat"><span>{t.planets}</span><strong>{planet.sy_pnum ?? ordered.length}</strong></div>
          </div>

          <div className="system-orbit-panel">
            <div className="system-orbit-top">
              <div><span className="system-atlas-label"><Orbit size={12} /> {t.orbitalMap}</span><strong>{ordered.length} {t.planets.toLowerCase()}</strong></div>
              <span className="system-map-caption"><Telescope size={12} /> {t.visual}</span>
            </div>
            <div className="system-orbit-axis"><span>{t.inner}</span><span>{t.outer}</span></div>
            <div className="system-orbit-list">
              {ordered.map((item, index) => {
                const distance = item.pl_orbsmax;
                const position = typeof distance === "number" && distance > 0 && maxOrbit > minOrbit
                  ? 18 + ((Math.log10(distance) - Math.log10(minOrbit)) / (Math.log10(maxOrbit) - Math.log10(minOrbit))) * 64
                  : 50;
                const selected = item.pl_name === planet.pl_name;
                return (
                  <button type="button" className={selected ? "system-orbit-row is-selected" : "system-orbit-row"}
                    key={item.pl_name} onClick={() => onSelect(item)} aria-pressed={selected}>
                    <span className="system-orbit-index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="system-orbit-track" aria-hidden="true">
                      <span className="system-orbit-line" />
                      <span className="system-orbit-star" />
                      <span className="system-orbit-planet" style={{ left: `${position}%` }} />
                    </span>
                    <span className="system-orbit-world">
                      <strong>{item.pl_name}</strong>
                      <small>{distance != null ? `${format(distance, language, 4)} ${t.au}` : t.noOrbit}</small>
                    </span>
                    <span className="system-orbit-chevron"><ArrowDownRight size={14} /></span>
                  </button>
                );
              })}
            </div>
            <div className="system-orbit-note"><Info size={14} /> {t.note}</div>
            <div className="system-atlas-source">{t.source}</div>
          </div>

          <div className="system-world-grid">
            {ordered.map((item) => (
              <button type="button" key={item.pl_name}
                className={item.pl_name === planet.pl_name ? "system-world-card is-selected" : "system-world-card"}
                onClick={() => onSelect(item.pl_name)} aria-pressed={item.pl_name === planet.pl_name}>
                <span className="system-world-card-kicker">{item.hostname}</span>
                <strong>{item.pl_name}</strong>
                <span className="system-world-card-stats">
                  <span><small>{t.planetRadius}</small><b>{format(item.pl_rade, language)} {t.earthR}</b></span>
                  <span><small>{t.mass}</small><b>{format(item.pl_bmasse, language)} {t.earth}</b></span>
                  <span><small>{t.period}</small><b>{format(item.pl_orbper, language, 3)} {t.days}</b></span>
                  <span><small>{t.equilibrium}</small><b>{format(item.pl_eqt, language, 0)} {t.kelvin}</b></span>
                </span>
                <span className="system-world-action">{t.select} <ArrowDownRight size={13} /></span>
              </button>
            ))}
          </div>
        </>}
    </section>
  );
}
