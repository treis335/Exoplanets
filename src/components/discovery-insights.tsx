"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "pt";
type YearCount = { year: number; count: number };
type MethodCount = { method: string; count: number };
type DiscoveryData = { years: YearCount[]; methods: MethodCount[]; totalByYear: number };

const labels = {
  en: {
    kicker: "The story of discovery",
    title: "How we find new worlds",
    intro: "Explore the pace of confirmed exoplanet discoveries and the techniques astronomers use to detect them.",
    annual: "Confirmed planets by discovery year",
    methods: "Most-used discovery methods",
    total: "records across the years shown",
    note: "Counts are grouped by discovery year and method in NASA PSCompPars. They describe the current archive snapshot, not a live count of every announcement ever made.",
    loading: "Loading NASA discovery statistics…",
    error: "Discovery statistics are temporarily unavailable.",
    source: "NASA EXOPLANET ARCHIVE · PSCOMPPARS",
    empty: "No discovery statistics are currently available.",
  },
  pt: {
    kicker: "A história das descobertas",
    title: "Como encontramos novos mundos",
    intro: "Explora o ritmo das descobertas de exoplanetas confirmados e as técnicas usadas pelos astrónomos para os detetar.",
    annual: "Planetas confirmados por ano de descoberta",
    methods: "Métodos de descoberta mais utilizados",
    total: "registos nos anos apresentados",
    note: "As contagens são agrupadas por ano e método de descoberta na tabela NASA PSCompPars. Representam o estado atual do arquivo, não uma contagem em tempo real de todos os anúncios alguma vez feitos.",
    loading: "A carregar estatísticas de descoberta da NASA…",
    error: "As estatísticas de descoberta estão temporariamente indisponíveis.",
    source: "NASA EXOPLANET ARCHIVE · PSCOMPPARS",
    empty: "Não existem estatísticas de descoberta disponíveis.",
  },
};

export default function DiscoveryInsights({ language }: { language: Language }) {
  const [data, setData] = useState<DiscoveryData | null>(null);
  const [failed, setFailed] = useState(false);
  const t = labels[language];

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/discovery-insights", { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error("NASA statistics unavailable");
        return result as DiscoveryData;
      })
      .then(setData)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const years = useMemo(() => data?.years.slice(-18) ?? [], [data]);
  const maxYearCount = Math.max(1, ...years.map((item) => item.count));
  const maxMethodCount = Math.max(1, ...(data?.methods ?? []).map((item) => item.count));
  const formatter = new Intl.NumberFormat(language === "pt" ? "pt-PT" : "en-US");

  return (
    <section className="discovery-insights" aria-labelledby="discovery-insights-title">
      <div className="discovery-insights-heading">
        <div className="section-kicker">{t.kicker}</div>
        <h2 className="section-title" id="discovery-insights-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>
      {!data && !failed && <div className="insights-state">{t.loading}</div>}
      {failed && <div className="insights-state" role="status">{t.error}</div>}
      {data && years.length === 0 && <div className="insights-state">{t.empty}</div>}
      {data && years.length > 0 && <>
        <div className="insights-total">
          <strong>{formatter.format(data.totalByYear)}</strong>
          <span>{t.total}</span>
        </div>
        <div className="insights-grid">
          <article className="insights-panel">
            <h3>{t.annual}</h3>
            <div className="timeline-chart" role="img" aria-label={t.annual}>
              {years.map((item) => (
                <div className="timeline-column" key={item.year} title={`${item.year}: ${formatter.format(item.count)}`}>
                  <span className="timeline-count">{formatter.format(item.count)}</span>
                  <div className="timeline-track"><span style={{ height: `${Math.max(3, (item.count / maxYearCount) * 100)}%` }} /></div>
                  <span className="timeline-year">{item.year}</span>
                </div>
              ))}
            </div>
          </article>
          <article className="insights-panel methods-panel">
            <h3>{t.methods}</h3>
            <div className="method-bars">
              {data.methods.map((item) => (
                <div className="method-row" key={item.method}>
                  <div className="method-row-label"><span>{item.method}</span><strong>{formatter.format(item.count)}</strong></div>
                  <div className="method-track"><span style={{ width: `${Math.max(2, (item.count / maxMethodCount) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          </article>
        </div>
        <p className="insights-note">{t.note}</p>
        <div className="insights-source">{t.source}</div>
      </>}
    </section>
  );
}
