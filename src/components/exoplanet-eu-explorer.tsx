"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronDown, Database, Orbit, Search, Star, Telescope } from "lucide-react";

type Language = "en" | "pt";
type EuPlanet = {
  name: string;
  planet_status: string;
  mass?: number;
  mass_error_min?: number;
  mass_error_max?: number;
  mass_sini?: number;
  radius?: number;
  radius_error_min?: number;
  radius_error_max?: number;
  orbital_period?: number;
  semi_major_axis?: number;
  eccentricity?: number;
  discovered?: number;
  updated?: string;
  publication?: string;
  detection_type?: string;
  mass_measurement_type?: string;
  radius_measurement_type?: string;
  alternate_names?: string;
  molecules?: string;
  star_name?: string;
  ra?: number;
  dec?: number;
  star_distance?: number;
  star_distance_error_min?: number;
  star_distance_error_max?: number;
  star_mass?: number;
  star_radius?: number;
  star_sp_type?: string;
  star_age?: number;
  star_teff?: number;
  mass_sini?: number;
  raw?: Record<string, string>;
};
type ApiResponse = { planets: EuPlanet[]; total: number; catalogueTotal: number; hasMore: boolean; retrievedAt: string; error?: string };

const copy = {
  en: {
    kicker: "Independent scientific catalogue", title: "Explore the Exoplanet.eu universe",
    intro: "A second scientific view of the known worlds. Browse the original catalogue records, stellar properties and published measurements without replacing NASA values.",
    search: "Search planets, host stars or alternate names…", all: "All statuses", confirmed: "Confirmed", candidate: "Candidate",
    controversial: "Controversial", retracted: "Retracted", worlds: "matching records", catalogue: "catalogue records",
    host: "Host star", mass: "Mass", radius: "Radius", period: "Orbital period", distance: "Star distance",
    details: "Open scientific record", hide: "Hide details", method: "Detection", year: "Discovery",
    massType: "Mass method", radiusType: "Radius method", eccentricity: "Eccentricity", axis: "Semi-major axis",
    coordinates: "Sky coordinates", spectral: "Spectral type", temperature: "Star temperature", age: "Star age",
    publication: "Publication status", molecules: "Molecules reported", aliases: "Other names",
    loading: "Loading the Exoplanet.eu catalogue…", more: "Load more worlds", source: "Original source: Exoplanet.eu",
    updated: "Catalogue snapshot retrieved", noResults: "No matching records", noResultsHint: "Try a different name or status.",
    unavailable: "Not reported", errorTitle: "Catalogue unavailable",
    integrity: "Values and uncertainties are displayed in the units and conventions supplied by Exoplanet.eu. Empty fields remain empty; no missing measurements are inferred.",
    statusNote: "Catalogue status is shown as published by Exoplanet.eu. It is not silently converted into NASA status labels.",
    units: "Mass and radius use Jupiter units (M♃, R♃). Orbital period is in days, distance in parsecs and semi-major axis in AU.", rawRecord: "Original CSV record",
  },
  pt: {
    kicker: "Catálogo científico independente", title: "Explorar o universo Exoplanet.eu",
    intro: "Uma segunda perspetiva científica sobre os mundos conhecidos. Explora os registos originais, as propriedades das estrelas e as medições publicadas, sem substituir os valores da NASA.",
    search: "Pesquisar planetas, estrelas ou nomes alternativos…", all: "Todos os estados", confirmed: "Confirmado", candidate: "Candidato",
    controversial: "Controverso", retracted: "Retirado", worlds: "registos encontrados", catalogue: "registos no catálogo",
    host: "Estrela hospedeira", mass: "Massa", radius: "Raio", period: "Período orbital", distance: "Distância da estrela",
    details: "Abrir registo científico", hide: "Ocultar detalhes", method: "Deteção", year: "Descoberta",
    massType: "Método da massa", radiusType: "Método do raio", eccentricity: "Excentricidade", axis: "Semieixo maior",
    coordinates: "Coordenadas celestes", spectral: "Tipo espectral", temperature: "Temperatura da estrela", age: "Idade da estrela",
    publication: "Estado da publicação", molecules: "Moléculas indicadas", aliases: "Outros nomes",
    loading: "A carregar o catálogo Exoplanet.eu…", more: "Carregar mais mundos", source: "Fonte original: Exoplanet.eu",
    updated: "Catálogo consultado", noResults: "Sem registos correspondentes", noResultsHint: "Experimenta outro nome ou estado.",
    unavailable: "Não indicado", errorTitle: "Catálogo indisponível",
    integrity: "Os valores e as incertezas são apresentados nas unidades e convenções fornecidas pela Exoplanet.eu. Os campos vazios permanecem vazios; não são inferidas medições em falta.",
    statusNote: "O estado do catálogo é apresentado tal como publicado pela Exoplanet.eu. Não é convertido silenciosamente nos estados da NASA.",
    units: "Massa e raio usam unidades de Júpiter (M♃, R♃). O período orbital é apresentado em dias, a distância em parsecs e o semieixo maior em UA.", rawRecord: "Registo CSV original",
  },
} as const;

function fmt(value: number | undefined, language: Language, digits = 3) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: digits })
    : "—";
}
function uncertainty(value: number | undefined, low: number | undefined, high: number | undefined, language: Language, digits = 3) {
  if (value == null) return "—";
  if (low == null && high == null) return fmt(value, language, digits);
  return `${fmt(value, language, digits)} −${fmt(low, language, digits)} / +${fmt(high, language, digits)}`;
}

export default function ExoplanetEuExplorer({ language }: { language: Language }) {
  const t = copy[language];
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [planets, setPlanets] = useState<EuPlanet[]>([]);
  const [total, setTotal] = useState(0);
  const [catalogueTotal, setCatalogueTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [retrievedAt, setRetrievedAt] = useState("");

  const load = useCallback(async (nextPage: number, append: boolean) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(nextPage), pageSize: "30", status });
      if (submittedQuery) params.set("q", submittedQuery);
      const response = await fetch(`/api/exoplanet-eu?${params.toString()}`);
      const data = await response.json() as ApiResponse;
      if (!response.ok) throw new Error(data.error || "Catalogue request failed");
      setPlanets((current) => append ? [...current, ...data.planets] : data.planets);
      setTotal(data.total);
      setCatalogueTotal(data.catalogueTotal);
      setHasMore(data.hasMore);
      setPage(nextPage);
      setRetrievedAt(data.retrievedAt);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Catalogue request failed");
      if (!append) setPlanets([]);
    } finally { setLoading(false); }
  }, [status, submittedQuery]);

  useEffect(() => { void load(1, false); }, [load]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedQuery(query.trim());
    setExpanded(null);
  };
  const statusOptions = [
    ["all", t.all], ["confirmed", t.confirmed], ["candidate", t.candidate],
    ["controversial", t.controversial], ["retracted", t.retracted],
  ];

  return (
    <section className="eu-explorer" id="exoplanet-eu" aria-labelledby="eu-explorer-title">
      <style jsx global>{`
        .eu-explorer{position:relative;margin:72px auto;padding:clamp(22px,4vw,48px);max-width:1480px;overflow:hidden;border:1px solid rgba(133,160,206,.2);border-radius:28px;background:radial-gradient(ellipse at 85% 0%,rgba(72,103,166,.18),transparent 42%),linear-gradient(145deg,#101827,#0b1220 70%);color:#eaf0fb}
        .eu-explorer:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.22;background-image:radial-gradient(#9fb9e8 1px,transparent 1px);background-size:38px 38px;mask-image:linear-gradient(120deg,black,transparent 65%)}
        .eu-explorer>*{position:relative}.eu-explorer-head{max-width:850px}.eu-explorer-kicker{display:flex;align-items:center;gap:9px;color:#a8c4f7;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:750}.eu-explorer h2{margin:14px 0 12px;font-size:clamp(30px,4vw,48px);line-height:1.08;letter-spacing:-.04em}.eu-explorer-intro{max-width:760px;color:#aab8cd;font-size:16px;line-height:1.75}
        .eu-explorer-tools{display:flex;gap:12px;flex-wrap:wrap;margin:28px 0 14px}.eu-explorer-search{display:flex;align-items:center;gap:10px;flex:1 1 320px;min-width:0;padding:0 15px;border:1px solid #34445f;border-radius:13px;background:#0a1220}.eu-explorer-search input{width:100%;height:48px;outline:0;border:0;background:transparent;color:#f5f8ff;font:inherit}.eu-explorer-search input::placeholder{color:#71829c}.eu-explorer-tools select{min-width:170px;padding:0 14px;border:1px solid #34445f;border-radius:13px;background:#111d30;color:#eaf0fb;font:inherit}
        .eu-explorer-counts{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:15px 0 22px;color:#94a6c0;font-size:13px}.eu-explorer-counts strong{color:#f2f6ff;font-size:19px}.eu-explorer-counts .eu-dot{width:4px;height:4px;border-radius:50%;background:#617797;margin:0 5px}
        .eu-explorer-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.eu-planet-card{min-width:0;padding:18px;border:1px solid rgba(135,158,195,.18);border-radius:17px;background:rgba(18,30,48,.84);transition:border-color .2s,transform .2s}.eu-planet-card:hover{border-color:rgba(134,177,255,.55);transform:translateY(-2px)}.eu-planet-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.eu-planet-status{padding:5px 9px;border-radius:20px;background:rgba(104,145,207,.14);color:#b7d0fa;font-size:10px;font-weight:750;letter-spacing:.08em;text-transform:uppercase}.eu-planet-year{color:#8ea1bd;font-size:12px}.eu-planet-name{margin:13px 0 3px;font-size:21px;font-weight:760;letter-spacing:-.025em;overflow-wrap:anywhere}.eu-planet-host{color:#92a4bf;font-size:13px;overflow-wrap:anywhere}.eu-planet-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:17px 0}.eu-planet-metric{padding:10px;border-radius:10px;background:rgba(5,12,23,.5);min-width:0}.eu-planet-metric span{display:block;color:#8092ad;font-size:10px;text-transform:uppercase;letter-spacing:.08em}.eu-planet-metric strong{display:block;margin-top:5px;color:#e6efff;font-size:14px;overflow-wrap:anywhere}.eu-planet-method{color:#9db0cc;font-size:12px;line-height:1.5;min-height:18px}.eu-planet-expand{display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:15px;padding:11px 0 0;border:0;border-top:1px solid rgba(135,158,195,.15);background:none;color:#b9d1f9;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.eu-planet-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px;padding-top:13px;border-top:1px solid rgba(135,158,195,.14)}.eu-planet-details div{min-width:0}.eu-planet-details span{display:block;color:#8092ad;font-size:10px;text-transform:uppercase;letter-spacing:.06em}.eu-planet-details strong{display:block;margin-top:4px;color:#dce7f8;font-size:12px;line-height:1.45;overflow-wrap:anywhere}.eu-explorer-note{margin-top:20px;padding:14px 16px;border:1px solid rgba(133,160,206,.16);border-radius:12px;color:#9eafc8;font-size:12px;line-height:1.65}.eu-explorer-source{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px;color:#7f91ac;font-size:11px}.eu-explorer-source a{color:#b9d1f9;text-decoration:none}.eu-explorer-source a:hover{text-decoration:underline}.eu-explorer-more{display:flex;justify-content:center;margin:22px 0 0}.eu-explorer-more button{padding:12px 20px;border:1px solid #435b80;border-radius:12px;background:#172842;color:#e6efff;font:inherit;font-weight:700;cursor:pointer}.eu-explorer-state{padding:35px 16px;text-align:center;color:#a6b6cc;border:1px dashed rgba(135,158,195,.24);border-radius:15px}.eu-explorer-error{margin:16px 0;padding:14px;border:1px solid rgba(248,113,113,.3);border-radius:12px;color:#fecaca;background:rgba(127,29,29,.12)}.eu-raw-data{grid-column:1/-1;margin-top:8px;padding-top:10px;border-top:1px solid rgba(135,158,195,.14)}.eu-raw-data summary{color:#b9d1f9;font-size:12px;font-weight:700;cursor:pointer}.eu-raw-data-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:12px}.eu-raw-data-grid div{min-width:0}.eu-raw-data-grid span{display:block;color:#8092ad;font-size:9px;overflow-wrap:anywhere}.eu-raw-data-grid strong{display:block;color:#dce7f8;font-size:11px;overflow-wrap:anywhere;white-space:pre-wrap}
        @media(max-width:900px){.eu-explorer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.eu-explorer{margin:42px 12px;padding:20px 14px;border-radius:20px}.eu-explorer-grid{grid-template-columns:1fr}.eu-explorer h2{font-size:30px}.eu-explorer-intro{font-size:14px}.eu-explorer-tools select{height:46px;flex:1}.eu-planet-card{padding:16px}.eu-explorer-source{flex-direction:column}}
      `}</style>
      <div className="eu-explorer-head">
        <div className="eu-explorer-kicker"><Telescope size={15} /> {t.kicker}</div>
        <h2 id="eu-explorer-title">{t.title}</h2>
        <p className="eu-explorer-intro">{t.intro}</p>
      </div>
      <form className="eu-explorer-tools" onSubmit={submitSearch}>
        <label className="eu-explorer-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t.all}>
          {statusOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </form>
      <div className="eu-explorer-counts" aria-live="polite">
        <strong>{total.toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</strong> {t.worlds}
        <i className="eu-dot" />
        <strong>{catalogueTotal.toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</strong> {t.catalogue}
      </div>
      {error && <div className="eu-explorer-error" role="alert">{t.errorTitle}: {error}</div>}
      {loading && planets.length === 0 ? <div className="eu-explorer-state">{t.loading}</div>
        : planets.length ? <div className="eu-explorer-grid">
          {planets.map((planet) => {
            const isExpanded = expanded === planet.name;
            return <article className="eu-planet-card" key={planet.name}>
              <div className="eu-planet-top"><span className="eu-planet-status">{planet.planet_status}</span><span className="eu-planet-year">{planet.discovered ?? "—"}</span></div>
              <h3 className="eu-planet-name">{planet.name}</h3>
              <div className="eu-planet-host"><Star size={12} style={{ display: "inline", marginRight: 5 }} />{planet.star_name || t.unavailable}</div>
              <div className="eu-planet-metrics">
                <div className="eu-planet-metric"><span>{t.mass} · M♃</span><strong>{uncertainty(planet.mass, planet.mass_error_min, planet.mass_error_max, language)}</strong></div>
                <div className="eu-planet-metric"><span>{t.radius} · R♃</span><strong>{uncertainty(planet.radius, planet.radius_error_min, planet.radius_error_max, language)}</strong></div>
                <div className="eu-planet-metric"><span>{t.period}</span><strong>{fmt(planet.orbital_period, language)} d</strong></div>
                <div className="eu-planet-metric"><span>{t.distance}</span><strong>{fmt(planet.star_distance, language)} pc</strong></div>
              </div>
              <div className="eu-planet-method">{planet.detection_type || t.unavailable}</div>
              <button type="button" className="eu-planet-expand" onClick={() => setExpanded(isExpanded ? null : planet.name)} aria-expanded={isExpanded}>
                {isExpanded ? t.hide : t.details}<ChevronDown size={14} style={{ transform: isExpanded ? "rotate(180deg)" : undefined }} />
              </button>
              {isExpanded && <div className="eu-planet-details">
                <div><span>{t.year}</span><strong>{planet.discovered ?? "—"}</strong></div>
                <div><span>{t.axis}</span><strong>{fmt(planet.semi_major_axis, language)} AU</strong></div>
                <div><span>{t.eccentricity}</span><strong>{fmt(planet.eccentricity, language)}</strong></div>
                <div><span>{t.massType}</span><strong>{planet.mass_measurement_type || t.unavailable}</strong></div>
                <div><span>{t.radiusType}</span><strong>{planet.radius_measurement_type || t.unavailable}</strong></div>
                <div><span>{t.spectral}</span><strong>{planet.star_sp_type || t.unavailable}</strong></div>
                <div><span>{t.temperature}</span><strong>{fmt(planet.star_teff, language, 0)} K</strong></div>
                <div><span>{t.age}</span><strong>{fmt(planet.star_age, language)} Gyr</strong></div>
                <div><span>{t.coordinates}</span><strong>{fmt(planet.ra, language, 5)}, {fmt(planet.dec, language, 5)}</strong></div>
                <div><span>{t.publication}</span><strong>{planet.publication || t.unavailable}</strong></div>
                <div><span>{t.mass} sin i</span><strong>{fmt(planet.mass_sini, language)} M♃</strong></div>
                <details className="eu-raw-data"><summary>{t.rawRecord} ({Object.keys(planet.raw ?? {}).length})</summary><div className="eu-raw-data-grid">{Object.entries(planet.raw ?? {}).map(([key, value]) => <div key={key}><span>{key}</span><strong>{value || "—"}</strong></div>)}</div></details>
                <div><span>{t.molecules}</span><strong>{planet.molecules || t.unavailable}</strong></div>
                <div><span>{t.aliases}</span><strong>{planet.alternate_names || t.unavailable}</strong></div>
              </div>}
            </article>;
          })}
        </div> : !loading && <div className="eu-explorer-state"><strong>{t.noResults}</strong><br />{t.noResultsHint}</div>}
      {hasMore && <div className="eu-explorer-more"><button type="button" disabled={loading} onClick={() => void load(page + 1, true)}>{loading ? t.loading : t.more} <ChevronDown size={14} /></button></div>}
      <div className="eu-explorer-note">{t.integrity}<br />{t.statusNote}<br />{t.units}</div>
      <div className="eu-explorer-source"><span><Database size={12} style={{ display: "inline", marginRight: 5 }} />{t.source} · {retrievedAt ? new Date(retrievedAt).toLocaleString(language === "pt" ? "pt-PT" : "en-US") : ""}</span><a href="https://exoplanet.eu/catalog/" target="_blank" rel="noreferrer">{t.source} <ArrowUpRight size={12} /></a></div>
    </section>
  );
}
