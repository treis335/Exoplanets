"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, ChevronRight, Orbit, Trash2 } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";
type SavedWorld = Pick<Exoplanet, "pl_name" | "hostname" | "pl_rade" | "pl_orbper" | "sy_dist" | "disc_year" | "discoverymethod">;
const STORAGE_KEY = "exoplanets-personal-observatory";

const labels = {
  en: {
    kicker: "YOUR PERSONAL SPACE", title: "Personal observatory",
    intro: "Keep the worlds that caught your attention. Your collection stays in this browser, ready for your next visit.",
    save: "Save selected world", saved: "Saved to observatory",
    emptyTitle: "Your observatory is waiting",
    empty: "Choose a planet in the catalogue and save it here to build your own collection of distant worlds.",
    worlds: "saved worlds", host: "Host star", radius: "Radius", period: "Orbital period",
    distance: "Distance", year: "Discovered", open: "Explore this world",
    remove: "Remove from observatory", local: "Stored only in this browser",
  },
  pt: {
    kicker: "O TEU ESPAÇO PESSOAL", title: "Observatório pessoal",
    intro: "Guarda os mundos que despertaram a tua curiosidade. A tua coleção fica neste navegador, pronta para a próxima visita.",
    save: "Guardar mundo selecionado", saved: "Guardado no observatório",
    emptyTitle: "O teu observatório está à espera",
    empty: "Escolhe um planeta no catálogo e guarda-o aqui para criares a tua coleção de mundos distantes.",
    worlds: "mundos guardados", host: "Estrela hospedeira", radius: "Raio", period: "Período orbital",
    distance: "Distância", year: "Descoberto em", open: "Explorar este mundo",
    remove: "Remover do observatório", local: "Guardado apenas neste navegador",
  },
};

function readSavedWorlds(): SavedWorld[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SavedWorld =>
      Boolean(item && typeof item === "object" && typeof item.pl_name === "string" && item.pl_name.length > 0)
    ).slice(0, 60);
  } catch {
    return [];
  }
}

function persist(worlds: SavedWorld[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(worlds));
  } catch {
    // The collection remains usable for this session if browser storage is unavailable.
  }
}

function metric(value: number | undefined, digits = 2) {
  return typeof value === "number" && Number.isFinite(value) ? value.toFixed(digits) : "—";
}

export default function PersonalObservatory({
  planet, language, onSelect,
}: {
  planet: Exoplanet | null;
  language: Language;
  onSelect: (planet: Exoplanet) => void;
}) {
  const [worlds, setWorlds] = useState<SavedWorld[]>([]);
  const [ready, setReady] = useState(false);
  const t = labels[language];
  const isSaved = Boolean(planet && worlds.some((world) => world.pl_name === planet.pl_name));

  useEffect(() => {
    setWorlds(readSavedWorlds());
    setReady(true);
  }, []);

  function saveSelected() {
    if (!planet || isSaved) return;
    const next: SavedWorld[] = [{
      pl_name: planet.pl_name, hostname: planet.hostname, pl_rade: planet.pl_rade,
      pl_orbper: planet.pl_orbper, sy_dist: planet.sy_dist,
      disc_year: planet.disc_year, discoverymethod: planet.discoverymethod,
    }, ...worlds].slice(0, 60);
    setWorlds(next);
    persist(next);
  }

  function removeWorld(name: string) {
    const next = worlds.filter((world) => world.pl_name !== name);
    setWorlds(next);
    persist(next);
  }

  return (
    <section className="personal-observatory" aria-labelledby="personal-observatory-title">
      <div className="personal-observatory-heading">
        <div className="personal-observatory-copy">
          <div className="section-kicker"><Orbit size={14} /> {t.kicker}</div>
          <h2 className="section-title" id="personal-observatory-title">{t.title}</h2>
          <p className="section-description">{t.intro}</p>
        </div>
        <div className="personal-observatory-action">
          <button type="button" onClick={saveSelected} disabled={!ready || !planet || isSaved}>
            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
            {isSaved ? t.saved : t.save}
          </button>
          <span>{worlds.length} {t.worlds}</span>
        </div>
      </div>
      {!ready ? <div className="observatory-empty" aria-hidden="true" />
        : worlds.length === 0 ? (
          <div className="observatory-empty">
            <span className="observatory-empty-icon"><Orbit size={20} /></span>
            <strong>{t.emptyTitle}</strong><p>{t.empty}</p>
          </div>
        ) : (
          <div className="observatory-grid">
            {worlds.map((world) => (
              <article className="observatory-card" key={world.pl_name}>
                <div className="observatory-card-top">
                  <span className="observatory-orb"><i /></span>
                  <button type="button" className="observatory-remove" onClick={() => removeWorld(world.pl_name)} aria-label={t.remove}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <h3>{world.pl_name}</h3>
                <p className="observatory-host">{world.hostname || t.host}</p>
                <div className="observatory-stats">
                  <span><small>{t.radius}</small><strong>{metric(world.pl_rade)} R⊕</strong></span>
                  <span><small>{t.period}</small><strong>{metric(world.pl_orbper)} d</strong></span>
                  <span><small>{t.distance}</small><strong>{metric(world.sy_dist)} pc</strong></span>
                  <span><small>{t.year}</small><strong>{world.disc_year ?? "—"}</strong></span>
                </div>
                <div className="observatory-card-bottom">
                  <span>{world.discoverymethod || "—"}</span>
                  <button type="button" onClick={() => onSelect(world as Exoplanet)}>{t.open} <ChevronRight size={14} /></button>
                </div>
              </article>
            ))}
          </div>
        )}
      <p className="observatory-storage-note"><Bookmark size={12} /> {t.local}</p>
    </section>
  );
}
