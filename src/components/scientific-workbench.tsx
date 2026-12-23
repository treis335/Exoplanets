"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Download, Filter, RefreshCw } from "lucide-react";

type Language = "en" | "pt";
type Filters = { massMin: string; massMax: string; periodMin: string; periodMax: string; tempMin: string; tempMax: string; method: string };
type PlanetRow = {
  pl_name: string; hostname?: string; discoverymethod?: string; disc_year?: number;
  pl_bmasse?: number; pl_rade?: number; pl_orbper?: number; pl_orbsmax?: number;
  pl_eqt?: number; st_teff?: number; st_spectype?: string; pl_bmassprov?: string;
  sy_pnum?: number; sy_snum?: number;
};
type ResponseData = { source: string; sourceUrl: string; catalogue: string; retrievedAt: string; count: number; limit: number; truncated: boolean; appliedFilters?: { massMin?: number; massMax?: number; periodMin?: number; periodMax?: number; tempMin?: number; tempMax?: number; method?: string | null }; planets: PlanetRow[]; error?: string };

const EMPTY_FILTERS: Filters = { massMin: "", massMax: "", periodMin: "", periodMax: "", tempMin: "", tempMax: "", method: "" };
const methods = ["Transit", "Radial Velocity", "Imaging", "Microlensing", "Eclipse Timing Variations", "Pulsar Timing", "Astrometry", "Orbital Brightness Modulation", "Disk Kinematics", "Pulsation Timing Variations", "Other"];
const palette = ["#7dd3fc", "#c4b5fd", "#fbbf24", "#86efac", "#f9a8d4", "#fdba74", "#a5b4fc", "#67e8f9"];

const text = {
  en: {
    kicker: "Scientific analysis workspace", title: "Explore the data, not just the catalogue",
    intro: "Build a reproducible NASA PSCompPars query with physical filters, inspect the resulting population and export the exact returned records.",
    mass: "Planet mass", period: "Orbital period", temp: "Equilibrium temperature", min: "Minimum", max: "Maximum",
    method: "Discovery method", all: "All methods", apply: "Run analysis", reset: "Reset filters",
    massChart: "Mass–radius population", orbitChart: "Orbital period vs. semi-major axis",
    massAxis: "Radius (Earth radii)", massValue: "Mass (Earth masses)", orbitAxis: "Semi-major axis (AU)", periodAxis: "Orbital period (days)",
    results: "Matching records", truncated: "The query reached the 2,000-record safety limit. Narrow the filters to inspect a smaller sample; exports contain the records returned here.",
    source: "Data provenance", retrieved: "Retrieved", exportCsv: "Export CSV", exportJson: "Export JSON",
    name: "Planet", host: "Host star", radius: "Radius", massShort: "Mass", periodShort: "Period", tempShort: "Teq", year: "Year",
    showing: "Showing the first 80 records. Exports include every returned record.", noResults: "No records match these filters.",
    note: "Only NASA PSCompPars records with pl_controv_flag = 0 are included. Filters operate on published catalogue values; missing values are not replaced with estimates. Equilibrium temperature is a model parameter, not surface temperature. The two scatter plots use only records with both required measurements.",
    methodLegend: "Colour indicates discovery method", loading: "Querying NASA TAP…", error: "Analysis unavailable",
    massHelp: "Earth masses (M⊕)", periodHelp: "Days", tempHelp: "Kelvin (K)",
  },
  pt: {
    kicker: "Espaço de análise científica", title: "Analisa os dados, não apenas o catálogo",
    intro: "Constrói uma consulta reproduzível à NASA PSCompPars com filtros físicos, inspeciona a população resultante e exporta os registos devolvidos.",
    mass: "Massa do planeta", period: "Período orbital", temp: "Temperatura de equilíbrio", min: "Mínimo", max: "Máximo",
    method: "Método de descoberta", all: "Todos os métodos", apply: "Executar análise", reset: "Limpar filtros",
    massChart: "Distribuição massa–raio", orbitChart: "Período orbital vs. semieixo maior",
    massAxis: "Raio (raios terrestres)", massValue: "Massa (massas terrestres)", orbitAxis: "Semieixo maior (UA)", periodAxis: "Período orbital (dias)",
    results: "Registos correspondentes", truncated: "A consulta atingiu o limite de segurança de 2.000 registos. Afina os filtros para analisar uma amostra menor; as exportações incluem todos os registos devolvidos.",
    source: "Proveniência dos dados", retrieved: "Consultado", exportCsv: "Exportar CSV", exportJson: "Exportar JSON",
    name: "Planeta", host: "Estrela", radius: "Raio", massShort: "Massa", periodShort: "Período", tempShort: "T equilíbrio", year: "Ano",
    showing: "A apresentar os primeiros 80 registos. As exportações incluem todos os registos devolvidos.", noResults: "Não existem registos que correspondam a estes filtros.",
    note: "Inclui apenas registos NASA PSCompPars com pl_controv_flag = 0. Os filtros usam valores publicados no catálogo; os dados em falta não são substituídos por estimativas. A temperatura de equilíbrio é um parâmetro de modelo, não a temperatura da superfície. Os gráficos usam apenas registos com as duas medições necessárias.",
    methodLegend: "A cor representa o método de descoberta", loading: "A consultar NASA TAP…", error: "Análise indisponível",
    massHelp: "Massas terrestres (M⊕)", periodHelp: "Dias", tempHelp: "Kelvin (K)",
  },
};

function number(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
function methodColor(method?: string) {
  if (!method) return "#64748b";
  let hash = 0;
  for (let i = 0; i < method.length; i += 1) hash = (hash * 31 + method.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}
function csvCell(value: unknown) {
  const raw = value == null ? "" : String(value);
  return `"${raw.replace(/"/g, '""')}"`;
}
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function ScatterPlot({ planets, xKey, yKey, xLabel, yLabel, logarithmic = false }: {
  planets: PlanetRow[]; xKey: "pl_rade" | "pl_orbsmax"; yKey: "pl_bmasse" | "pl_orbper";
  xLabel: string; yLabel: string; logarithmic?: boolean;
}) {
  const width = 560; const height = 300; const left = 58; const right = 18; const top = 18; const bottom = 48;
  const points = planets.flatMap((planet) => {
    const x = number(planet[xKey]); const y = number(planet[yKey]);
    if (x == null || y == null || x <= 0 || y <= 0) return [];
    return [{ planet, x: logarithmic ? Math.log10(x) : x, y: logarithmic ? Math.log10(y) : y }];
  });
  if (!points.length) return <div className="science-workbench-empty">—</div>;
  const xs = points.map((point) => point.x); const ys = points.map((point) => point.y);
  const xMin = Math.min(...xs); const xMax = Math.max(...xs); const yMin = Math.min(...ys); const yMax = Math.max(...ys);
  const xRange = xMax - xMin || 1; const yRange = yMax - yMin || 1;
  const px = (value: number) => left + ((value - xMin) / xRange) * (width - left - right);
  const py = (value: number) => height - bottom - ((value - yMin) / yRange) * (height - top - bottom);
  return <svg className="science-scatter" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${yLabel} by ${xLabel}`}>
    {[0, 1, 2, 3].map((tick) => {
      const y = top + tick * ((height - top - bottom) / 3);
      const x = left + tick * ((width - left - right) / 3);
      const yValue = yMax - (tick / 3) * yRange;
      const xValue = xMin + (tick / 3) * xRange;
      const yTick = logarithmic ? Number((10 ** yValue).toPrecision(2)).toString() : yValue.toFixed(1);
      const xTick = logarithmic ? Number((10 ** xValue).toPrecision(2)).toString() : xValue.toFixed(1);
      return <g key={tick}>
        <line x1={left} x2={width - right} y1={y} y2={y} stroke="rgba(148,163,184,.16)" />
        <line x1={x} x2={x} y1={top} y2={height - bottom} stroke="rgba(148,163,184,.09)" />
        <text x={left - 9} y={y + 4} textAnchor="end" fill="#8292aa" fontSize="10">{yTick}</text>
        <text x={x} y={height - bottom + 16} textAnchor="middle" fill="#8292aa" fontSize="10">{xTick}</text>
      </g>;
    })}
    <line x1={left} x2={width - right} y1={height - bottom} y2={height - bottom} stroke="#64748b" />
    <line x1={left} x2={left} y1={top} y2={height - bottom} stroke="#64748b" />
    {points.map(({ planet, x, y }) => <circle key={planet.pl_name} cx={px(x)} cy={py(y)} r="3.3" fill={methodColor(planet.discoverymethod)} fillOpacity=".78" stroke="#0b1220" strokeWidth=".7"><title>{planet.pl_name} · {planet.discoverymethod ?? "Unknown"}</title></circle>)}
    <text x={(left + width - right) / 2} y={height - 12} textAnchor="middle" fill="#a8b7cc" fontSize="11">{xLabel}{logarithmic ? " · log scale" : ""}</text>
    <text transform={`translate(15 ${(top + height - bottom) / 2}) rotate(-90)`} textAnchor="middle" fill="#a8b7cc" fontSize="11">{yLabel}{logarithmic ? " · log scale" : ""}</text>
  </svg>;
}

export default function ScientificWorkbench({ language }: { language: Language }) {
  const t = text[language];
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [data, setData] = useState<ResponseData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (nextFilters: Filters) => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      Object.entries(nextFilters).forEach(([key, value]) => { if (value.trim()) params.set(key, value.trim()); });
      const response = await fetch(`/api/science-workbench?${params.toString()}`);
      const result = await response.json() as ResponseData;
      if (!response.ok) throw new Error(result.error || "NASA query failed");
      setData(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "NASA query failed");
      setData(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(EMPTY_FILTERS); }, [load]);

  const update = (key: keyof Filters, value: string) => setFilters((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void load(filters); };
  const exportRows = useMemo(() => data?.planets ?? [], [data?.planets]);
  const methodCounts = useMemo(() => {
    const counts = new Map<string, number>();
    exportRows.forEach((planet) => { const key = planet.discoverymethod || "Unknown"; counts.set(key, (counts.get(key) ?? 0) + 1); });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [exportRows]);

  const exportCsv = () => {
    if (!data) return;
    const columns: (keyof PlanetRow)[] = ["pl_name", "hostname", "discoverymethod", "disc_year", "pl_bmasse", "pl_rade", "pl_orbper", "pl_orbsmax", "pl_eqt", "st_teff", "st_spectype", "pl_bmassprov", "sy_pnum", "sy_snum"];
    const metadataColumns = ["catalogue_source", "catalogue_version", "retrieved_at"];
    const rows = [[...columns, ...metadataColumns].join(","), ...data.planets.map((planet) => [
      ...columns.map((key) => csvCell(planet[key])),
      csvCell(data.source), csvCell(data.catalogue), csvCell(data.retrievedAt),
    ].join(","))];
    download("exoplanets-nasa-pscomppars.csv", rows.join("\n"), "text/csv;charset=utf-8");
  };
  const exportJson = () => {
    if (!data) return;
    download("exoplanets-nasa-pscomppars.json", JSON.stringify({ source: data.source, sourceUrl: data.sourceUrl, catalogue: data.catalogue, retrievedAt: data.retrievedAt, appliedFilters: data.appliedFilters, planets: data.planets }, null, 2), "application/json");
  };
  const formatter = new Intl.NumberFormat(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: 3 });

  return <section className="science-workbench" id="science-workbench" aria-labelledby="science-workbench-title">
    <style jsx>{`
      .science-workbench{max-width:1480px;margin:76px auto;padding:clamp(22px,4vw,48px);border:1px solid rgba(120,153,202,.22);border-radius:26px;background:radial-gradient(ellipse at 92% 0%,rgba(53,92,155,.2),transparent 42%),#0d1625;color:#e8effb}
      .science-workbench-head{max-width:850px}.science-workbench-kicker{display:flex;align-items:center;gap:8px;color:#a8c4f7;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}.science-workbench h2{margin:13px 0;font-size:clamp(30px,4vw,46px);letter-spacing:-.04em;line-height:1.08}.science-workbench-intro{color:#aab8cd;font-size:15px;line-height:1.7}
      .science-filter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:26px 0 14px}.science-filter-group{padding:14px;border:1px solid rgba(137,160,197,.2);border-radius:14px;background:rgba(17,29,47,.75)}.science-filter-group>strong{display:block;margin-bottom:10px;font-size:13px}.science-filter-fields{display:grid;grid-template-columns:1fr 1fr;gap:8px}.science-filter-fields label{color:#8294ae;font-size:10px}.science-filter-fields input,.science-filter-group select{display:block;width:100%;height:39px;margin-top:5px;padding:0 9px;border:1px solid #354763;border-radius:8px;background:#091321;color:#f2f6ff;font:inherit;font-size:13px;min-width:0}
      .science-workbench-actions{display:flex;gap:9px;flex-wrap:wrap}.science-workbench-actions button,.science-export-actions button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:0 15px;border:1px solid #49648d;border-radius:10px;background:#19304e;color:#eef5ff;font:inherit;font-size:12px;font-weight:750;cursor:pointer}.science-workbench-actions button:disabled,.science-export-actions button:disabled{opacity:.45;cursor:not-allowed}.science-workbench-actions .science-reset{background:transparent;border-color:#394b65;color:#aebdd2}
      .science-result-head{display:flex;align-items:end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:30px 0 14px}.science-result-count{font-size:13px;color:#a9bad1}.science-result-count strong{display:block;color:#f5f8ff;font-size:27px}.science-export-actions{display:flex;gap:8px;flex-wrap:wrap}.science-workbench-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.science-chart-panel{min-width:0;padding:16px;border:1px solid rgba(137,160,197,.18);border-radius:16px;background:rgba(15,27,44,.78)}.science-chart-panel h3{margin:0 0 12px;font-size:14px}.science-scatter{display:block;width:100%;height:auto;overflow:visible}.science-workbench-legend{display:flex;gap:9px;flex-wrap:wrap;margin-top:8px;color:#9eafc6;font-size:10px}.science-workbench-legend span{display:inline-flex;align-items:center;gap:5px}.science-workbench-legend i{width:7px;height:7px;border-radius:50%}.science-workbench-table-wrap{overflow:auto;margin-top:15px;border:1px solid rgba(137,160,197,.18);border-radius:14px}.science-workbench table{width:100%;border-collapse:collapse;min-width:680px;font-size:12px}.science-workbench th,.science-workbench td{padding:11px 12px;border-bottom:1px solid rgba(137,160,197,.12);text-align:left;white-space:nowrap}.science-workbench th{color:#8fa4c2;background:rgba(7,15,27,.7);font-size:10px;text-transform:uppercase;letter-spacing:.06em}.science-workbench td{color:#dce7f7}.science-workbench-note,.science-workbench-provenance{margin-top:16px;padding:13px 15px;border:1px solid rgba(137,160,197,.16);border-radius:12px;color:#9eafc6;font-size:11px;line-height:1.65}.science-workbench-provenance{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.science-workbench-state{padding:25px;text-align:center;color:#aab8cd;border:1px dashed rgba(137,160,197,.25);border-radius:13px;margin-top:18px}
      @media(max-width:850px){.science-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.science-workbench-charts{grid-template-columns:1fr}}
      @media(max-width:560px){.science-workbench{margin:44px 12px;padding:20px 14px;border-radius:19px}.science-filter-grid{grid-template-columns:1fr}.science-workbench h2{font-size:29px}.science-workbench-intro{font-size:14px}.science-result-head{align-items:stretch}.science-export-actions button{flex:1}}
    `}</style>
    <div className="science-workbench-head">
      <div className="science-workbench-kicker"><Activity size={15} /> {t.kicker}</div>
      <h2 id="science-workbench-title">{t.title}</h2>
      <p className="science-workbench-intro">{t.intro}</p>
    </div>
    <form onSubmit={submit}>
      <div className="science-filter-grid">
        {([
          { key: "mass", title: t.mass, min: "massMin", max: "massMax", hint: t.massHelp },
          { key: "period", title: t.period, min: "periodMin", max: "periodMax", hint: t.periodHelp },
          { key: "temp", title: t.temp, min: "tempMin", max: "tempMax", hint: t.tempHelp },
        ] as const).map((group) => <div className="science-filter-group" key={group.key}>
          <strong>{group.title} <small>· {group.hint}</small></strong>
          <div className="science-filter-fields">
            <label>{t.min}<input type="number" min="0" step="any" value={filters[group.min]} onChange={(event) => update(group.min, event.target.value)} /></label>
            <label>{t.max}<input type="number" min="0" step="any" value={filters[group.max]} onChange={(event) => update(group.max, event.target.value)} /></label>
          </div>
        </div>)}
        <div className="science-filter-group"><strong>{t.method}</strong><select value={filters.method} onChange={(event) => update("method", event.target.value)}><option value="">{t.all}</option>{methods.map((method) => <option value={method} key={method}>{method}</option>)}</select></div>
      </div>
      <div className="science-workbench-actions">
        <button type="submit" disabled={loading}><Filter size={14} /> {loading ? t.loading : t.apply}</button>
        <button type="button" className="science-reset" disabled={loading} onClick={() => { setFilters(EMPTY_FILTERS); void load(EMPTY_FILTERS); }}><RefreshCw size={13} /> {t.reset}</button>
      </div>
    </form>
    {error && <div className="science-workbench-state" role="alert">{t.error}: {error}</div>}
    {loading && !data && <div className="science-workbench-state">{t.loading}</div>}
    {data && <>
      <div className="science-result-head">
        <div className="science-result-count"><strong>{formatter.format(data.count)}{data.truncated ? "+" : ""}</strong>{t.results}</div>
        <div className="science-export-actions"><button type="button" onClick={exportCsv}><Download size={14} /> {t.exportCsv}</button><button type="button" onClick={exportJson}><Download size={14} /> {t.exportJson}</button></div>
      </div>
      {data.truncated && <div className="science-workbench-state">{t.truncated}</div>}
      {data.count === 0 ? <div className="science-workbench-state">{t.noResults}</div> : <>
        <div className="science-workbench-charts">
          <article className="science-chart-panel"><h3>{t.massChart}</h3><ScatterPlot planets={data.planets} xKey="pl_rade" yKey="pl_bmasse" xLabel={t.massAxis} yLabel={t.massValue} /></article>
          <article className="science-chart-panel"><h3>{t.orbitChart}</h3><ScatterPlot planets={data.planets} xKey="pl_orbsmax" yKey="pl_orbper" xLabel={t.orbitAxis} yLabel={t.periodAxis} logarithmic /></article>
        </div>
        <div className="science-workbench-legend"><span>{t.methodLegend}:</span>{methodCounts.map(([method]) => <span key={method}><i style={{ background: methodColor(method) }} />{method}</span>)}</div>
        <div className="science-workbench-table-wrap"><table><thead><tr><th>{t.name}</th><th>{t.host}</th><th>{t.massShort} · M⊕</th><th>{t.radius} · R⊕</th><th>{t.periodShort} · d</th><th>{t.tempShort} · K</th><th>{t.year}</th></tr></thead><tbody>
          {data.planets.slice(0, 80).map((planet) => <tr key={planet.pl_name}><td>{planet.pl_name}</td><td>{planet.hostname || "—"}</td><td>{planet.pl_bmasse == null ? "—" : formatter.format(planet.pl_bmasse)}</td><td>{planet.pl_rade == null ? "—" : formatter.format(planet.pl_rade)}</td><td>{planet.pl_orbper == null ? "—" : formatter.format(planet.pl_orbper)}</td><td>{planet.pl_eqt == null ? "—" : formatter.format(planet.pl_eqt)}</td><td>{planet.disc_year ?? "—"}</td></tr>)}
        </tbody></table></div>
        {data.count > 80 && <div className="science-workbench-note">{t.showing}</div>}
      </>}
      <div className="science-workbench-note">{t.note}</div>
      <div className="science-workbench-provenance"><span><strong>{t.source}:</strong> {data.source} · {data.catalogue}</span><span>{t.retrieved}: {new Date(data.retrievedAt).toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</span><a href={data.sourceUrl} target="_blank" rel="noreferrer">NASA Exoplanet Archive ↗</a></div>
    </>}
  </section>;
}
