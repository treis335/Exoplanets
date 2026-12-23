"use client";

import { useMemo } from "react";
import { Award, Check, Compass, LockKeyhole, Rocket, Sparkles, Telescope } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";
type Mission = { id: string; title: string; description: string; reward: number; icon: typeof Rocket; target: Exoplanet | null; action: string };

export default function MissionControl({ planets, selected, language, onSelect, xp, visitedHosts, multiSystemVisited, methodDiscovered }: {
  planets: Exoplanet[];
  selected: Exoplanet | null;
  language: Language;
  onSelect: (planet: Exoplanet) => void;
  xp: number;
  visitedHosts: string[];
  multiSystemVisited: boolean;
  methodDiscovered: boolean;
}) {
  const pt = language === "pt";

  const targets = useMemo(() => {
    const multi = planets.find((planet) => Number(planet.sy_pnum ?? 0) > 1) ?? null;
    const transit = planets.find((planet) => (planet.discoverymethod ?? "").toLowerCase().includes("transit")) ?? null;
    return [
      { id: "first-contact", title: pt ? "Primeiro contacto" : "First contact", description: pt ? "Entra num mundo confirmado e abre o seu perfil." : "Select a confirmed world and open its profile.", reward: 100, icon: Rocket, target: planets[0] ?? null, action: pt ? "Iniciar exploração" : "Begin exploration" },
      { id: "system-hunter", title: pt ? "Caçador de sistemas" : "System hunter", description: pt ? "Visita um sistema com mais do que um planeta conhecido." : "Visit a host system with more than one known planet.", reward: 150, icon: Compass, target: multi, action: pt ? "Visitar sistema" : "Visit system" },
      { id: "transit-detective", title: pt ? "Detetive de trânsitos" : "Transit detective", description: pt ? "Descobre um planeta identificado pelo método de trânsito." : "Find a planet discovered using the transit method.", reward: 200, icon: Telescope, target: transit, action: pt ? "Investigar planeta" : "Investigate planet" },
    ] satisfies Mission[];
  }, [planets, pt]);

  const completed = new Set<string>();
  if (visitedHosts.length > 0) completed.add("first-contact");
  if (multiSystemVisited) completed.add("system-hunter");
  if (methodDiscovered) completed.add("transit-detective");
  const nextLevel = Math.floor(xp / 360) + 1;
  const levelProgress = xp % 360;
  const rank = nextLevel >= 6 ? (pt ? "Cartógrafo cósmico" : "Cosmic cartographer") : nextLevel >= 4 ? (pt ? "Pioneiro estelar" : "Stellar pioneer") : nextLevel >= 2 ? (pt ? "Navegador" : "Star navigator") : (pt ? "Cadete espacial" : "Space cadet");

  function launch(mission: Mission) {
    if (!mission.target) return;
    onSelect(mission.target);
  }

  return (
    <section className="mission-control" id="missions" aria-labelledby="mission-title">
      <div className="mission-topline">
        <div><div className="section-kicker"><Sparkles size={14} /> {pt ? "A tua jornada" : "Your journey"}</div>
          <h2 id="mission-title">{pt ? "Missões de exploração" : "Exploration missions"}</h2>
          <p>{pt ? "Cada descoberta aproxima-te dos segredos da galáxia." : "Every discovery brings you closer to the secrets of the galaxy."}</p></div>
        <div className="mission-rank"><Award size={22} /><span>{pt ? "NÍVEL" : "LEVEL"} {nextLevel}</span><strong>{rank}</strong><small>{xp.toLocaleString(pt ? "pt-PT" : "en-US")} XP</small></div>
      </div>
      <div className="xp-track" aria-label={pt ? "Progresso de experiência" : "Experience progress"}><span style={{ width: `${(levelProgress / 300) * 100}%` }} /></div>
      <div className="xp-caption"><span>{pt ? "Progresso para o próximo nível" : "Progress to next level"}</span><strong>{levelProgress} / 360 XP</strong></div>
      <div className="mission-grid">
        {targets.map((mission) => {
          const done = completed.has(mission.id);
          const Icon = mission.icon;
          return <article className={`mission-card ${done ? "is-complete" : ""}`} key={mission.id}>
            <div className="mission-card-head"><span className="mission-icon"><Icon size={19} /></span><span className="mission-reward">{done ? <Check size={13} /> : <Sparkles size={12} />}{done ? (pt ? "Concluída" : "Completed") : `+ ${mission.reward} XP`}</span></div>
            <h3>{mission.title}</h3><p>{mission.description}</p>
            {mission.target ? <button type="button" onClick={() => launch(mission)} disabled={done}>{done ? (pt ? "Missão concluída" : "Mission completed") : mission.action}<Rocket size={14} /></button>
              : <div className="mission-locked"><LockKeyhole size={13} /> {pt ? "Sem alvo disponível nesta sincronização" : "No target available in this sync"}</div>}
          </article>;
        })}
      </div>
      {selected && <div className="mission-current"><span className="live-dot" /> {pt ? "A explorar agora" : "Currently exploring"} <strong>{selected.pl_name}</strong><span>{selected.hostname}</span></div>}
    </section>
  );
}
