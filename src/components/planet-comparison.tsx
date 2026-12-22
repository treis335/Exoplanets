"use client";

import { useEffect, useMemo, useState } from "react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";
type Metric = { key: string; label: string; unit: string; get: (planet: Exoplanet) => number | undefined; earth: number; digits: number };

const translations = {
  en: {
    kicker: "Put worlds side by side",
    title: "Compare with Earth",
    intro: "Choose up to three confirmed exoplanets and compare their published measurements against our own planet.",
    choose: "Choose a planet",
    placeholder: "Select from loaded discoveries…",
    earth: "Earth",
    radius: "Radius", mass: "Mass", density: "Density", period: "Orbital period",
    orbit: "Average orbital distance", temperature: "Equilibrium temperature",
    gravity: "Estimated surface gravity", earthRef: "Earth reference",
    missing: "Not reported", noPlanets: "Load the catalog to start comparing worlds.",
    note: "Values come from NASA PSCompPars. Earth values are reference values, not an entry from the exoplanet archive. Gravity is calculated from mass and radius only when the archive identifies the mass as a true mass; minimum-mass / M sin(i) values are not used. Equilibrium temperature is a model estimate, not surface temperature.",
    remove: "Remove",
  },
  pt: {
    kicker: "Coloca os mundos lado a lado",
    title: "Compara com a Terra",
    intro: "Escolhe até três exoplanetas confirmados e compara as medições publicadas com as do nosso planeta.",
    choose: "Escolher planeta",
    placeholder: "Selecionar das descobertas carregadas…",
    earth: "Terra",
    radius: "Raio", mass: "Massa", density: "Densidade", period: "Período orbital",
    orbit: "Distância orbital média", temperature: "Temperatura de equilíbrio",
    gravity: "Gravidade à superfície estimada", earthRef: "Referência terrestre",
    missing: "Não indicado", noPlanets: "Carrega o catálogo para começares a comparar mundos.",
    note: "Os valores dos exoplanetas vêm da NASA PSCompPars. Os valores da Terra são referências, não um registo do arquivo de exoplanetas. A gravidade é calculada a partir da massa e do raio apenas quando o arquivo identifica a massa como massa real; valores de massa mínima / M sin(i) não são usados. A temperatura de equilíbrio é uma estimativa de modelo, não a temperatura da superfície.",
    remove: "Remover",
  },
};

function format(input: number | undefined, digits: number, language: Language) {
  if (input == null || !Number.isFinite(input)) return "—";
  return new Intl.NumberFormat(language === "pt" ? "pt-PT" : "en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(input);
}

function hasReliableMass(planet: Exoplanet) {
  const provenance = planet.pl_bmassprov?.toLowerCase() ?? "";
  return Boolean(provenance) && !provenance.includes("sin") && !provenance.includes("minimum");
}

export default function PlanetComparison({
  planets,
  language,
  initialPlanet,
}: {
  planets: Exoplanet[];
  language: Language;
  initialPlanet?: string;
}) {
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const t = translations[language];

  useEffect(() => {
    if (selectedNames.length === 0 && initialPlanet && planets.some((planet) => planet.pl_name === initialPlanet)) {
      setSelectedNames([initialPlanet]);
    }
  }, [initialPlanet, planets, selectedNames.length]);

  const selectedPlanets = useMemo(
    () => selectedNames.map((name) => planets.find((planet) => planet.pl_name === name)).filter((planet): planet is Exoplanet => Boolean(planet)),
    [planets, selectedNames],
  );

  const metrics: Metric[] = [
    { key: "radius", label: t.radius, unit: "R⊕", get: (p) => p.pl_rade, earth: 1, digits: 2 },
    { key: "mass", label: t.mass, unit: "M⊕", get: (p) => p.pl_bmasse, earth: 1, digits: 2 },
    { key: "density", label: t.density, unit: "g/cm³", get: (p) => p.pl_dens, earth: 5.514, digits: 2 },
    { key: "period", label: t.period, unit: language === "pt" ? "dias" : "days", get: (p) => p.pl_orbper, earth: 365.256, digits: 2 },
    { key: "orbit", label: t.orbit, unit: "AU", get: (p) => p.pl_orbsmax, earth: 1, digits: 4 },
    { key: "temperature", label: t.temperature, unit: "K", get: (p) => p.pl_eqt, earth: 255, digits: 0 },
    {
      key: "gravity", label: t.gravity, unit: "g", earth: 1, digits: 2,
      get: (p) => hasReliableMass(p) && p.pl_bmasse != null && p.pl_rade != null && p.pl_rade > 0
        ? p.pl_bmasse / (p.pl_rade * p.pl_rade)
        : undefined,
    },
  ];

  function setPlanet(index: number, name: string) {
    setSelectedNames((current) => {
      const next = [...current];
      if (!name) {
        next.splice(index, 1);
        return next;
      }
      if (next.some((value, i) => value === name && i !== index)) return current;
      next[index] = name;
      return next.filter(Boolean).slice(0, 3);
    });
  }

  return (
    <section className="comparison-section" aria-labelledby="comparison-title">
      <div className="comparison-heading">
        <div className="section-kicker">{t.kicker}</div>
        <h2 className="section-title" id="comparison-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>
      <div className="comparison-selectors">
        {[0, 1, 2].map((index) => (
          <label className="comparison-select" key={index}>
            <span>{t.choose} {index + 1}</span>
            <select value={selectedNames[index] ?? ""} onChange={(event) => setPlanet(index, event.target.value)} disabled={planets.length === 0}>
              <option value="">{t.placeholder}</option>
              {planets.map((planet) => (
                <option key={planet.pl_name} value={planet.pl_name} disabled={selectedNames.some((name, i) => name === planet.pl_name && i !== index)}>
                  {planet.pl_name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {planets.length === 0 ? <div className="comparison-empty">{t.noPlanets}</div> : (
        <div className="comparison-table-wrap" role="region" aria-label={t.title} tabIndex={0}>
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">{t.earthRef}</th>
                <th scope="col" className="earth-column">{t.earth}</th>
                {selectedPlanets.map((planet) => <th scope="col" key={planet.pl_name}>{planet.pl_name}</th>)}
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.key}>
                  <th scope="row">{metric.label}</th>
                  <td className="earth-column"><strong>{format(metric.earth, metric.digits, language)}</strong><small>{metric.unit}</small></td>
                  {selectedPlanets.map((planet) => {
                    const result = metric.get(planet);
                    return <td key={planet.pl_name}>
                      <strong>{format(result, metric.digits, language)}</strong>
                      <small>{result == null ? t.missing : metric.unit}</small>
                    </td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="comparison-note">{t.note}</p>
    </section>
  );
}
