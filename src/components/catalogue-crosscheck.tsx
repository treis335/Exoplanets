"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeftRight, Search, Database, AlertCircle } from "lucide-react";

type Language = "en" | "pt";
type NasaPlanet = {
  pl_name: string; hostname?: string; pl_bmasse?: number; pl_rade?: number;
  pl_orbper?: number; pl_eqt?: number; discoverymethod?: string; disc_year?: number;
  pl_bmassprov?: string;
};
type EuPlanet = {
  name: string; star_name?: string; mass?: number; radius?: number;
  orbital_period?: number; discovered?: number; detection_type?: string;
  planet_status?: string; mass_measurement_type?: string; radius_measurement_type?: string;
};
type SearchResponse<T> = { source?: string; retrievedAt?: string; planets?: T[]; error?: string };
type Pair = { key: string; nasa?: NasaPlanet; eu?: EuPlanet };

const copy = {
  en: {
    kicker: "Independent catalogue cross-check", title: "One world, two scientific records",
    intro: "Search NASA and Exoplanet.eu together. Exact name matches are paired side by side; records are never merged or averaged.",
    placeholder: "Try TRAPPIST-1 b, 51 Pegasi b…", search: "Compare catalogues", min: "Enter at least 2 characters to search both sources.",
    matched: "Exact name matches", nasaOnly: "NASA results without an exact Exoplanet.eu match",
    euOnly: "Exoplanet.eu results without an exact NASA match", noResults: "No records found in either returned search result.",
    notMatched: "No exact name match in this search result", nasa: "NASA · PSCompPars",
    eu: "Exoplanet.eu", host: "Host star", mass: "Mass", radius: "Radius",
    period: "Orbital period", temp: "Equilibrium temperature", method: "Discovery method",
    status: "Catalogue status", year: "Discovery year", massBasis: "Mass basis",
    nasaUnits: "NASA values: Earth masses (M⊕), Earth radii (R⊕), days and kelvin.",
    euUnits: "Exoplanet.eu values: Jupiter masses (M♃), Jupiter radii (R♃), days. Original units are preserved.",
    integrity: "A match means only that the normalized planet names are identical apart from letter case and surrounding whitespace. It does not prove that the records describe the same physical solution. Different values, units, uncertainties, definitions and catalogue status remain independent.",
    retrieved: "Retrieved", loading: "Searching both catalogues…", error: "Could not complete the cross-check.",
    source: "Source records", viewNASA: "NASA archive", viewEU: "Exoplanet.eu catalogue",
  },
  pt: {
    kicker: "Verificação entre catálogos independentes", title: "Um mundo, dois registos científicos",
    intro: "Pesquisa simultaneamente na NASA e na Exoplanet.eu. Os nomes exatamente correspondentes são apresentados lado a lado; os registos nunca são fundidos nem alvo de médias.",
    placeholder: "Experimenta TRAPPIST-1 b, 51 Pegasi b…", search: "Comparar catálogos", min: "Introduz pelo menos 2 caracteres para pesquisar as duas fontes.",
    matched: "Correspondências exatas", nasaOnly: "Resultados NASA sem correspondência exata na Exoplanet.eu",
    euOnly: "Resultados Exoplanet.eu sem correspondência exata na NASA", noResults: "Não foram encontrados registos nos resultados devolvidos.",
    notMatched: "Sem correspondência exata neste resultado de pesquisa", nasa: "NASA · PSCompPars",
    eu: "Exoplanet.eu", host: "Estrela hospedeira", mass: "Massa", radius: "Raio",
    period: "Período orbital", temp: "Temperatura de equilíbrio", method: "Método de descoberta",
    status: "Estado no catálogo", year: "Ano de descoberta", massBasis: "Base da massa",
    nasaUnits: "Valores NASA: massas terrestres (M⊕), raios terrestres (R⊕), dias e kelvin.",
    euUnits: "Valores Exoplanet.eu: massas de Júpiter (M♃), raios de Júpiter (R♃), dias. As unidades originais são preservadas.",
    integrity: "Uma correspondência significa apenas que os nomes normalizados são idênticos, ignorando maiúsculas/minúsculas e espaços exteriores. Não prova que os registos descrevam a mesma solução física. Valores, unidades, incertezas, definições e estados dos catálogos diferentes permanecem independentes.",
    retrieved: "Consultado", loading: "A pesquisar nos dois catálogos…", error: "Não foi possível concluir a comparação.",
    source: "Registos de origem", viewNASA: "Arquivo NASA", viewEU: "Catálogo Exoplanet.eu",
  },
};

function fmt(value: number | undefined, language: Language, digits = 3) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: digits })
    : "—";
}
function keyName(name: string) { return name.trim().toLocaleLowerCase("en"); }

function RecordPanel({ title, planet, language, missing }: {
  title: string; planet?: NasaPlanet | EuPlanet; language: Language; missing: string;
}) {
  const t = copy[language];
  if (!planet) return <div className="cross-record cross-missing"><strong>{title}</strong><span>{missing}</span></div>;
  const nasa = "pl_name" in planet;
  return <article className="cross-record">
    <div className="cross-record-head"><strong>{title}</strong><span>{nasa ? planet.pl_name : planet.name}</span></div>
    <dl>
      <div><dt>{t.host}</dt><dd>{nasa ? planet.hostname || "—" : planet.star_name || "—"}</dd></div>
      <div><dt>{t.mass}</dt><dd>{nasa ? `${fmt(planet.pl_bmasse, language)} M⊕` : `${fmt(planet.mass, language)} M♃`}</dd></div>
      <div><dt>{t.radius}</dt><dd>{nasa ? `${fmt(planet.pl_rade, language)} R⊕` : `${fmt(planet.radius, language)} R♃`}</dd></div>
      <div><dt>{t.period}</dt><dd>{nasa ? fmt(planet.pl_orbper, language) : fmt(planet.orbital_period, language)} d</dd></div>
      {nasa
        ? <><div><dt>{t.temp}</dt><dd>{fmt(planet.pl_eqt, language, 1)} K</dd></div><div><dt>{t.massBasis}</dt><dd>{planet.pl_bmassprov || "—"}</dd></div><div><dt>{t.method}</dt><dd>{planet.discoverymethod || "—"}</dd></div><div><dt>{t.year}</dt><dd>{planet.disc_year ?? "—"}</dd></div></>
        : <><div><dt>{t.status}</dt><dd>{planet.planet_status || "—"}</dd></div><div><dt>{t.method}</dt><dd>{planet.detection_type || "—"}</dd></div><div><dt>{t.year}</dt><dd>{planet.discovered ?? "—"}</dd></div><div><dt>{t.massBasis}</dt><dd>{planet.mass_measurement_type || "—"}</dd></div></>}
    </dl>
  </article>;
}

export default function CatalogueCrosscheck({ language }: { language: Language }) {
  const t = copy[language];
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [nasa, setNasa] = useState<NasaPlanet[]>([]);
  const [eu, setEu] = useState<EuPlanet[]>([]);
  const [nasaTime, setNasaTime] = useState("");
  const [euTime, setEuTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pairs = useMemo(() => {
    const nasaMap = new Map(nasa.map((planet) => [keyName(planet.pl_name), planet]));
    const euMap = new Map(eu.map((planet) => [keyName(planet.name), planet]));
    const keys = new Set([...nasaMap.keys(), ...euMap.keys()]);
    return [...keys].sort().map((key) => ({ key, nasa: nasaMap.get(key), eu: euMap.get(key) })) as Pair[];
  }, [nasa, eu]);
  const matched = pairs.filter((pair) => pair.nasa && pair.eu);
  const nasaOnly = pairs.filter((pair) => pair.nasa && !pair.eu);
  const euOnly = pairs.filter((pair) => pair.eu && !pair.nasa);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) { setSubmitted(""); setNasa([]); setEu([]); return; }
    setLoading(true); setError(""); setSubmitted(term);
    try {
      const encoded = encodeURIComponent(term);
      const [nasaResponse, euResponse] = await Promise.all([
        fetch(`/api/exoplanets?q=${encoded}&page=1&pageSize=100`),
        fetch(`/api/exoplanet-eu?q=${encoded}&page=1&pageSize=60&status=all`),
      ]);
      const [nasaData, euData] = await Promise.all([
        nasaResponse.json() as Promise<SearchResponse<NasaPlanet>>,
        euResponse.json() as Promise<SearchResponse<EuPlanet>>,
      ]);
      if (!nasaResponse.ok || !euResponse.ok) throw new Error(nasaData.error || euData.error || "Catalogue search failed");
      setNasa(nasaData.planets ?? []); setEu(euData.planets ?? []);
      setNasaTime(nasaData.retrievedAt ?? ""); setEuTime(euData.retrievedAt ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Catalogue search failed");
      setNasa([]); setEu([]);
    } finally { setLoading(false); }
  }

  return <section className="catalogue-crosscheck" id="catalogue-crosscheck" aria-labelledby="crosscheck-title">
    <style jsx>{`
      .catalogue-crosscheck{max-width:1480px;margin:72px auto;padding:clamp(22px,4vw,48px);border:1px solid rgba(133,160,206,.2);border-radius:26px;background:radial-gradient(ellipse at 86% 0%,rgba(85,116,181,.17),transparent 43%),#0c1524;color:#eaf0fb}
      .crosscheck-head{max-width:850px}.crosscheck-kicker{display:flex;align-items:center;gap:8px;color:#a8c4f7;font-size:11px;font-weight:800;letter-spacing:.15em;text-transform:uppercase}.catalogue-crosscheck h2{margin:13px 0;font-size:clamp(29px,4vw,44px);line-height:1.08;letter-spacing:-.04em}.crosscheck-intro{color:#aab8cd;font-size:15px;line-height:1.7}
      .crosscheck-form{display:flex;gap:10px;margin:24px 0 10px}.crosscheck-input{display:flex;align-items:center;gap:9px;flex:1;min-width:0;padding:0 13px;border:1px solid #354763;border-radius:11px;background:#091321}.crosscheck-input input{width:100%;height:48px;min-width:0;border:0;outline:0;background:transparent;color:#f2f6ff;font:inherit}.crosscheck-form button{padding:0 17px;border:1px solid #49648d;border-radius:10px;background:#19304e;color:#eef5ff;font:inherit;font-size:12px;font-weight:750;cursor:pointer}.crosscheck-form button:disabled{opacity:.5;cursor:wait}
      .crosscheck-state{margin-top:16px;padding:17px;border:1px dashed rgba(137,160,197,.24);border-radius:12px;color:#aab8cd;font-size:13px;line-height:1.6}.crosscheck-error{display:flex;gap:8px;color:#fecaca;border-color:rgba(248,113,113,.3)}
      .crosscheck-summary{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}.crosscheck-summary span{padding:8px 11px;border:1px solid rgba(137,160,197,.17);border-radius:9px;background:rgba(17,29,47,.65);font-size:12px;color:#aab8cd}.crosscheck-summary strong{color:#f4f7ff;font-size:16px;margin-right:5px}
      .crosscheck-group{margin-top:25px}.crosscheck-group h3{margin:0 0 12px;color:#dce7f7;font-size:16px}.crosscheck-list{display:grid;gap:12px}.crosscheck-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cross-record{min-width:0;padding:15px;border:1px solid rgba(137,160,197,.17);border-radius:13px;background:rgba(17,29,47,.72)}.cross-record-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:12px}.cross-record-head strong{color:#b9d1f9;font-size:11px;text-transform:uppercase;letter-spacing:.08em}.cross-record-head span{font-size:14px;font-weight:750;overflow-wrap:anywhere}.cross-record dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0}.cross-record dl div{min-width:0}.cross-record dt{color:#8193ae;font-size:10px;text-transform:uppercase;letter-spacing:.06em}.cross-record dd{margin:4px 0 0;color:#e4edf9;font-size:12px;overflow-wrap:anywhere}.cross-missing{display:flex;flex-direction:column;justify-content:center;gap:9px;min-height:180px;border-style:dashed;color:#8193ae}.cross-missing strong{font-size:11px;color:#b9d1f9;text-transform:uppercase;letter-spacing:.08em}.crosscheck-provenance{margin-top:20px;padding:14px 16px;border:1px solid rgba(133,160,206,.16);border-radius:12px;color:#9eafc8;font-size:12px;line-height:1.7}.crosscheck-sources{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;color:#8193ae;font-size:11px}.crosscheck-sources a{color:#b9d1f9;text-decoration:none}.crosscheck-sources a:hover{text-decoration:underline}
      @media(max-width:700px){.catalogue-crosscheck{margin:42px 12px;padding:20px 14px;border-radius:19px}.crosscheck-form{flex-direction:column}.crosscheck-form button{min-height:44px}.crosscheck-pair{grid-template-columns:1fr}.cross-record dl{gap:8px}}
    `}</style>
    <div className="crosscheck-head">
      <div className="crosscheck-kicker"><ArrowLeftRight size={15} /> {t.kicker}</div>
      <h2 id="crosscheck-title">{t.title}</h2><p className="crosscheck-intro">{t.intro}</p>
    </div>
    <form className="crosscheck-form" onSubmit={submit}>
      <label className="crosscheck-input"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.placeholder} aria-label={t.placeholder} /></label>
      <button type="submit" disabled={loading || query.trim().length < 2}>{loading ? t.loading : t.search}</button>
    </form>
    {!submitted && <div className="crosscheck-state">{t.min}</div>}
    {error && <div className="crosscheck-state crosscheck-error" role="alert"><AlertCircle size={16} />{t.error}: {error}</div>}
    {submitted && !loading && !error && <>
      {pairs.length === 0 ? <div className="crosscheck-state">{t.noResults}</div> : <>
        <div className="crosscheck-summary"><span><strong>{matched.length}</strong>{t.matched}</span><span><strong>{nasaOnly.length}</strong>{t.nasaOnly}</span><span><strong>{euOnly.length}</strong>{t.euOnly}</span></div>
        {matched.length > 0 && <div className="crosscheck-group"><h3>{t.matched}</h3><div className="crosscheck-list">{matched.slice(0,20).map((pair) => <div className="crosscheck-pair" key={pair.key}>
          <RecordPanel title={t.nasa} planet={pair.nasa} language={language} missing={t.notMatched} />
          <RecordPanel title={t.eu} planet={pair.eu} language={language} missing={t.notMatched} />
        </div>)}</div></div>}
        {nasaOnly.length > 0 && <div className="crosscheck-group"><h3>{t.nasaOnly}</h3><div className="crosscheck-list">{nasaOnly.slice(0,12).map((pair) => <div className="crosscheck-pair" key={pair.key}>
          <RecordPanel title={t.nasa} planet={pair.nasa} language={language} missing={t.notMatched} /><RecordPanel title={t.eu} language={language} missing={t.notMatched} />
        </div>)}</div></div>}
        {euOnly.length > 0 && <div className="crosscheck-group"><h3>{t.euOnly}</h3><div className="crosscheck-list">{euOnly.slice(0,12).map((pair) => <div className="crosscheck-pair" key={pair.key}>
          <RecordPanel title={t.nasa} language={language} missing={t.notMatched} /><RecordPanel title={t.eu} planet={pair.eu} language={language} missing={t.notMatched} />
        </div>)}</div></div>}
      </>}
      <div className="crosscheck-provenance"><strong>{t.source}</strong><br />{t.nasa}: {t.retrieved} {nasaTime ? new Date(nasaTime).toLocaleString(language === "pt" ? "pt-PT" : "en-US") : "—"}<br />{t.eu}: {t.retrieved} {euTime ? new Date(euTime).toLocaleString(language === "pt" ? "pt-PT" : "en-US") : "—"}<br />{t.nasaUnits}<br />{t.euUnits}<br /><br />{t.integrity}
        <div className="crosscheck-sources"><a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noreferrer">{t.viewNASA}</a><a href="https://exoplanet.eu/catalog/" target="_blank" rel="noreferrer">{t.viewEU}</a></div>
      </div>
    </>}
  </section>;
}
