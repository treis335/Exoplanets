"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Database, Orbit, Search, Sparkles } from "lucide-react";

const UniverseScene = dynamic(() => import("@/components/universe-scene"), { ssr: false });

type Planet = {
  pl_name: string;
  hostname?: string;
  discoverymethod?: string;
  disc_year?: number;
  pl_rade?: number;
  pl_bmasse?: number;
  pl_orbper?: number;
  sy_dist?: number;
  sy_snum?: number;
  sy_pnum?: number;
  st_teff?: number;
  pl_eqt?: number;
};

function value(input: number | undefined, digits = 1) {
  return typeof input === "number" && Number.isFinite(input) ? input.toFixed(digits) : "—";
}

export default function Home() {
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Planet | null>(null);
  const [sourceTime, setSourceTime] = useState("");

  useEffect(() => {
    fetch("/api/exoplanets")
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data.planets)) {
          setPlanets(data.planets);
          setSelected(data.planets.find((p: Planet) => p.pl_name === "TRAPPIST-1 e") ?? data.planets[0] ?? null);
          setSourceTime(data.retrievedAt ?? "");
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => planets.filter((planet) =>
    [planet.pl_name, planet.hostname, planet.discoverymethod].some((item) =>
      item?.toLowerCase().includes(query.toLowerCase())
    )
  ), [planets, query]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" /> EXOPLANETS</div>
        <div className="top-meta"><span><i className="live-dot" /> LIVE DATA</span><span>DEEP SPACE / 001</span></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">Beyond our solar system</div>
          <h1>Worlds<br /><span>unseen.</span></h1>
          <p className="hero-sub">A window into distant planetary systems. Explore real worlds discovered beyond our Sun.</p>
        </div>
        <div className="scene-wrap"><UniverseScene /></div>
        <div className="scene-hint"><Orbit size={13} /> Drag to explore · Scroll to zoom</div>

        <aside className="hero-panel">
          <div className="panel-kicker">Featured exploration / 01</div>
          <div className="panel-title">{selected?.pl_name ?? "TRAPPIST-1 e"}</div>
          <div className="panel-desc">A distant world orbiting another star. Every measurement below comes from the NASA Exoplanet Archive.</div>
          <div className="panel-rule" />
          <div className="stat-grid">
            <div><div className="stat-label">Host star</div><div className="stat-value">{selected?.hostname ?? "TRAPPIST-1"}</div></div>
            <div><div className="stat-label">Distance</div><div className="stat-value">{value(selected?.sy_dist)}<span className="stat-unit">pc</span></div></div>
            <div><div className="stat-label">Radius</div><div className="stat-value">{value(selected?.pl_rade)}<span className="stat-unit">Earth</span></div></div>
            <div><div className="stat-label">Orbital period</div><div className="stat-value">{value(selected?.pl_orbper)}<span className="stat-unit">days</span></div></div>
          </div>
          <div className="panel-rule" />
          <button className="outline-button" onClick={() => document.getElementById("discoveries")?.scrollIntoView({ behavior: "smooth" })}>Explore the catalogue <ArrowDownRight size={13} style={{ display: "inline", marginLeft: 7 }} /></button>
        </aside>
      </section>

      <section className="data-strip">
        <div className="data-cell"><div className="data-number">{planets.length ? planets.length.toLocaleString("en-US") : "—"}</div><div className="data-caption">Worlds in this view</div></div>
        <div className="data-cell"><div className="data-number">5,800+</div><div className="data-caption">Confirmed exoplanets · approx.</div></div>
        <div className="data-cell"><div className="data-number">1</div><div className="data-caption">Living data source</div></div>
        <div className="data-cell"><div className="data-number"><span className="live-dot" />NASA</div><div className="data-caption">Scientific archive</div></div>
      </section>

      <section className="content-section" id="discoveries">
        <div className="section-head">
          <div><div className="section-kicker">The archive / 01—120</div><h2 className="section-title">Recently catalogued worlds</h2></div>
          <label className="search-box"><Search size={15} color="#7f8ca5" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search planets, stars, methods..." /></label>
        </div>
        {loading ? <div className="loading-line">Connecting to the NASA Exoplanet Archive…</div> : (
          <div className="planet-grid">
            {filtered.slice(0, 60).map((planet) => (
              <button className="planet-card" key={planet.pl_name} onClick={() => { setSelected(planet); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <div className="planet-card-top"><span className="planet-orb" /><span className="status">Confirmed</span></div>
                <div className="planet-name">{planet.pl_name}</div>
                <div className="planet-host">{planet.hostname ?? "Host star unknown"}</div>
                <div className="planet-meta"><span><strong>{value(planet.pl_rade)}</strong> R⊕</span><span><strong>{planet.disc_year ?? "—"}</strong> discovery</span></div>
              </button>
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && <div className="loading-line">No worlds match this search.</div>}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 24, color: "#66748d", fontSize: 9, letterSpacing: ".1em", flexWrap: "wrap" }}>
          <span><Database size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} /> SOURCE: NASA EXOPLANET ARCHIVE · PSCompPars</span>
          <span>{sourceTime ? `DATA RETRIEVED: ${new Date(sourceTime).toLocaleString()}` : "SCIENTIFIC DATA · LIVE CONNECTION"}</span>
        </div>
      </section>

      <footer className="footer"><span>EXOPLANETS — A journey beyond the familiar</span><span><Sparkles size={11} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} /> Built for curious minds</span></footer>
    </main>
  );
}
