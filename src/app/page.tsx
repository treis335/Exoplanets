"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ChevronDown, Database, Orbit, Search, Sparkles } from "lucide-react";
import type { Exoplanet, CatalogSource } from "@/lib/catalog/types";

const UniverseScene = dynamic(() => import("@/components/universe-scene"), { ssr: false });
const PAGE_SIZE = 48;

function value(input: number | undefined, digits = 1) {
  return typeof input === "number" && Number.isFinite(input) ? input.toFixed(digits) : "—";
}

function formatDate(input: string) {
  if (!input) return "Awaiting archive";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(input));
}

export default function Home() {
  const [planets, setPlanets] = useState<Exoplanet[]>([]);
  const [sources, setSources] = useState<CatalogSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("all");
  const [selected, setSelected] = useState<Exoplanet | null>(null);
  const [sourceTime, setSourceTime] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetch("/api/catalog/sources")
      .then((response) => response.json())
      .then((data) => setSources(Array.isArray(data.sources) ? data.sources : []))
      .catch(() => setSources([]));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setPage(1);
    setMethod("all");

    const params = new URLSearchParams({ page: "1", pageSize: String(PAGE_SIZE) });
    if (search) params.set("q", search);

    fetch(`/api/exoplanets?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load the catalog.");
        return data;
      })
      .then((data) => {
        const rows = Array.isArray(data.planets) ? data.planets as Exoplanet[] : [];
        setPlanets(rows);
        setSelected((current) => rows.find((planet) => planet.pl_name === current?.pl_name)
          ?? rows.find((planet) => planet.pl_name === "TRAPPIST-1 e")
          ?? rows[0]
          ?? null);
        setSourceTime(data.retrievedAt ?? "");
        setHasMore(Boolean(data.hasMore));
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load the catalog.");
        setPlanets([]);
        setHasMore(false);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [search]);

  const methods = useMemo(
    () => Array.from(new Set(planets.map((planet) => planet.discoverymethod).filter(Boolean))).sort() as string[],
    [planets],
  );

  const filtered = useMemo(
    () => method === "all" ? planets : planets.filter((planet) => planet.discoverymethod === method),
    [planets, method],
  );

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page + 1), pageSize: String(PAGE_SIZE) });
      if (search) params.set("q", search);
      const response = await fetch(`/api/exoplanets?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load more worlds.");
      const rows = Array.isArray(data.planets) ? data.planets as Exoplanet[] : [];
      setPlanets((current) => {
        const known = new Set(current.map((planet) => planet.pl_name));
        return [...current, ...rows.filter((planet) => !known.has(planet.pl_name))];
      });
      setPage(page + 1);
      setHasMore(Boolean(data.hasMore));
      setSourceTime(data.retrievedAt ?? sourceTime);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load more worlds.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Exoplanets home"><span className="brand-mark" /> EXOPLANETS</a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#discoveries">Discoveries</a>
          <a href="#data-sources">Data sources</a>
        </nav>
        <div className="top-meta"><span><i className="live-dot" /> ARCHIVE CONNECTED</span></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">A living map of distant worlds</div>
          <h1>Worlds<br /><span>unseen.</span></h1>
          <p className="hero-sub">Travel beyond our solar system. Explore confirmed exoplanets and the stars they call home — powered by real astronomical data.</p>
        </div>
        <div className="scene-wrap"><UniverseScene /></div>
        <div className="scene-hint"><Orbit size={13} /> Drag to rotate · Pinch or scroll to zoom</div>

        <aside className="hero-panel">
          <div className="panel-kicker">Selected world / NASA archive</div>
          <div className="panel-title">{selected?.pl_name ?? "Explore the catalogue"}</div>
          <div className="panel-desc">{selected ? `Orbiting ${selected.hostname ?? "an unlisted host star"}. Measurements are published values; the 3D artwork is illustrative.` : "Select a world from the catalog to inspect its published parameters."}</div>
          <div className="panel-rule" />
          <div className="stat-grid">
            <div><div className="stat-label">Host star</div><div className="stat-value">{selected?.hostname ?? "—"}</div></div>
            <div><div className="stat-label">Distance</div><div className="stat-value">{value(selected?.sy_dist)}<span className="stat-unit">pc</span></div></div>
            <div><div className="stat-label">Radius</div><div className="stat-value">{value(selected?.pl_rade)}<span className="stat-unit">R⊕</span></div></div>
            <div><div className="stat-label">Orbital period</div><div className="stat-value">{value(selected?.pl_orbper)}<span className="stat-unit">days</span></div></div>
          </div>
          <div className="panel-rule" />
          <div className="panel-footnote"><span className="verified-dot" /> Confirmed planet · NASA PSCompPars</div>
          <button className="outline-button" onClick={() => document.getElementById("discoveries")?.scrollIntoView({ behavior: "smooth" })}>Explore discoveries <ArrowDownRight size={14} /></button>
        </aside>
      </section>

      <section className="data-strip" aria-label="Catalog overview">
        <div className="data-cell"><div className="data-number">{planets.length.toLocaleString("en-US")}</div><div className="data-caption">Worlds loaded</div></div>
        <div className="data-cell"><div className="data-number">{sources.filter((source) => source.status === "available").length || 1}</div><div className="data-caption">Connected data source</div></div>
        <div className="data-cell"><div className="data-number">{sources.filter((source) => source.status === "planned").length}</div><div className="data-caption">Sources in roadmap</div></div>
        <div className="data-cell"><div className="data-number"><span className="live-dot" /> NASA</div><div className="data-caption">Scientific archive</div></div>
      </section>

      <section className="content-section" id="discoveries">
        <div className="section-head">
          <div>
            <div className="section-kicker">The scientific catalog</div>
            <h2 className="section-title">Discover distant worlds</h2>
            <p className="section-description">Search confirmed exoplanets, inspect their host stars and explore published measurements. Composite values can come from different publications, so they are not always one internally consistent solution.</p>
          </div>
          <label className="search-box">
            <Search size={16} />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search planets, stars, methods…" aria-label="Search the exoplanet catalog" />
            {searchInput && <button type="button" className="clear-search" onClick={() => setSearchInput("")} aria-label="Clear search">×</button>}
          </label>
        </div>

        <div className="catalog-toolbar">
          <div className="catalog-count">{loading ? "Updating catalog…" : `${filtered.length.toLocaleString("en-US")} worlds shown`}</div>
          <label className="filter-select">
            <span>Discovery method</span>
            <span className="select-control">
              <select value={method} onChange={(event) => setMethod(event.target.value)}>
                <option value="all">All methods</option>
                {methods.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
              <ChevronDown size={14} />
            </span>
          </label>
        </div>

        {error && <div className="catalog-error" role="alert">{error}</div>}
        {loading ? (
          <div className="planet-grid" aria-label="Loading catalog">
            {Array.from({ length: 6 }).map((_, index) => <div className="planet-skeleton" key={index} />)}
          </div>
        ) : filtered.length > 0 ? (
          <div className="planet-grid">
            {filtered.map((planet) => (
              <button
                className={`planet-card ${selected?.pl_name === planet.pl_name ? "is-selected" : ""}`}
                key={planet.pl_name}
                onClick={() => { setSelected(planet); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                aria-pressed={selected?.pl_name === planet.pl_name}
              >
                <div className="planet-card-top"><span className="planet-orb" /><span className="status">Confirmed</span></div>
                <div className="planet-name">{planet.pl_name}</div>
                <div className="planet-host">{planet.hostname ?? "Host star unknown"}</div>
                <div className="planet-meta"><span><strong>{value(planet.pl_rade)}</strong> R⊕</span><span><strong>{planet.disc_year ?? "—"}</strong> discovered</span></div>
                <div className="planet-method">{planet.discoverymethod ?? "Discovery method not listed"}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state"><Search size={22} /><strong>No worlds found</strong><span>Try another planet name, host star or discovery method.</span></div>
        )}

        {hasMore && !loading && method === "all" && (
          <div className="load-more-wrap">
            <button className="load-more-button" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Loading more worlds…" : "Load more discoveries"}
              {!loadingMore && <ChevronDown size={16} />}
            </button>
          </div>
        )}
        <div className="source-meta">
          <span><Database size={13} /> NASA EXOPLANET ARCHIVE · PSCompPars · CONFIRMED ONLY</span>
          <span>{formatDate(sourceTime)}</span>
        </div>
      </section>

      <section className="sources-section" id="data-sources">
        <div className="section-kicker">Built to grow</div>
        <h2 className="section-title">One universe. Many sources.</h2>
        <p className="section-description">The catalog is designed around independent data providers. New missions and scientific archives can be connected without rebuilding the experience.</p>
        <div className="source-grid">
          {sources.map((source) => (
            <article className={`source-card ${source.status === "available" ? "source-active" : ""}`} key={source.id}>
              <div className="source-card-top"><Database size={17} /><span className={`source-status ${source.status}`}>{source.status === "available" ? "Connected" : "Planned"}</span></div>
              <h3>{source.name}</h3>
              <p>{source.description}</p>
              <div className="source-tags">{source.dataTypes.map((type) => <span key={type}>{type}</span>)}</div>
              <a href={source.url} target="_blank" rel="noreferrer">Explore source <ArrowDownRight size={13} /></a>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer"><span>EXOPLANETS — A journey beyond the familiar</span><span><Sparkles size={12} /> Science-led exploration</span></footer>
    </main>
  );
}
