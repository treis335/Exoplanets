"use client";

import { useState } from "react";
import { ArrowUpRight, Orbit, Ruler, Scale, Timer } from "lucide-react";

type Language = "en" | "pt";
type World = {
  id: string; name: string; kind: string; radius: number; mass: number;
  distance: number; year: number; gravity: number; colour: string; fact: string;
};

const worlds: World[] = [
  { id:"mercury",name:"Mercury",kind:"Terrestrial planet",radius:2439.7,mass:.0553,distance:.387,year:.2408467,gravity:3.7,colour:"#a99b8d",fact:"The smallest planet and the closest to the Sun. Its surface preserves a heavily cratered record of early Solar System history." },
  { id:"venus",name:"Venus",kind:"Terrestrial planet",radius:6051.8,mass:.815,distance:.723,year:.615197,gravity:8.87,colour:"#d9ad78",fact:"A dense carbon-dioxide atmosphere creates an extreme greenhouse effect. Venus has the hottest planetary surface in the Solar System." },
  { id:"earth",name:"Earth",kind:"Terrestrial planet",radius:6371,mass:1,distance:1,year:1,gravity:9.80665,colour:"#4b9fd4",fact:"The only world currently known to host life. Liquid water is stable on much of its surface." },
  { id:"mars",name:"Mars",kind:"Terrestrial planet",radius:3389.5,mass:.107,distance:1.524,year:1.8808,gravity:3.71,colour:"#c87555",fact:"A cold desert with ancient river valleys, polar ice and evidence that liquid water once flowed on its surface." },
  { id:"jupiter",name:"Jupiter",kind:"Gas giant",radius:69911,mass:317.83,distance:5.204,year:11.862,gravity:24.79,colour:"#c99a75",fact:"The largest planet. Its atmosphere contains long-lived storms, including the Great Red Spot, and it has a vast moon system." },
  { id:"saturn",name:"Saturn",kind:"Gas giant",radius:58232,mass:95.16,distance:9.583,year:29.457,gravity:10.44,colour:"#d6c18e",fact:"A giant planet surrounded by an extensive ring system made mostly of water-ice particles." },
  { id:"uranus",name:"Uranus",kind:"Ice giant",radius:25362,mass:14.54,distance:19.191,year:84.0168,gravity:8.69,colour:"#8acbd0",fact:"An ice giant with an extreme axial tilt: it rotates almost on its side, producing unusual seasonal cycles." },
  { id:"neptune",name:"Neptune",kind:"Ice giant",radius:24622,mass:17.15,distance:30.07,year:164.8,gravity:11.15,colour:"#547bd5",fact:"A distant ice giant with supersonic winds and a dynamic atmosphere. It takes about 165 Earth years to orbit the Sun." },
];

const copy = {
  en: {
    kicker:"Our cosmic neighbourhood", title:"The Solar System", intro:"Start with the eight planets we know best. Explore measured properties, compare worlds with Earth and discover what makes each one different.",
    planets:"Eight planets", select:"Select a planet", radius:"Mean radius", mass:"Mass", distance:"Average distance from Sun", year:"Orbital period", gravity:"Gravity", earth:"Earth = 1", au:"AU", years:"Earth years",
    source:"Scientific data: NASA / JPL planetary physical parameters and NASA Planet Compare. Values are rounded for readability.",
    open:"Open NASA data", fact:"Explore this world", kind:"Planet type",
  },
  pt: {
    kicker:"A nossa vizinhança cósmica", title:"O Sistema Solar", intro:"Começa pelos oito planetas que melhor conhecemos. Explora propriedades medidas, compara mundos com a Terra e descobre o que distingue cada um.",
    planets:"Oito planetas", select:"Seleciona um planeta", radius:"Raio médio", mass:"Massa", distance:"Distância média ao Sol", year:"Período orbital", gravity:"Gravidade", earth:"Terra = 1", au:"UA", years:"anos terrestres",
    source:"Dados científicos: parâmetros físicos planetários da NASA / JPL e NASA Planet Compare. Valores arredondados para facilitar a leitura.",
    open:"Abrir dados NASA", fact:"Explora este mundo", kind:"Tipo de planeta",
  }
} as const;

export default function SolarSystemExplorer({ language }: { language: Language }) {
  const t = copy[language];
  const [selectedId, setSelectedId] = useState("earth");
  const selected = worlds.find((world) => world.id === selectedId) ?? worlds[2];
  const format = (number: number, digits = 2) => number.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: digits });
  const kindLabel = (kind: string) => language === "pt" ? ({ "Terrestrial planet": "Planeta rochoso", "Gas giant": "Gigante gasoso", "Ice giant": "Gigante de gelo" }[kind] ?? kind) : kind;
  return (
    <section className="solar-explorer" id="solar-system" aria-labelledby="solar-title">
      <div className="solar-heading">
        <div className="section-kicker"><Orbit size={14}/>{t.kicker}</div>
        <h2 className="section-title" id="solar-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>
      <div className="solar-layout">
        <div className="solar-planet-list" aria-label={t.planets}>
          {worlds.map((world,index) => (
            <button type="button" key={world.id} className={selectedId === world.id ? "solar-planet-choice is-active" : "solar-planet-choice"} onClick={() => setSelectedId(world.id)} aria-pressed={selectedId === world.id}>
              <span className="solar-planet-dot" style={{backgroundColor:world.colour}}>{index+1}</span>
              <span>{world.name}</span>
              <small>{kindLabel(world.kind)}</small>
            </button>
          ))}
        </div>
        <article className="solar-detail">
          <div className="solar-detail-visual">
            <div className="solar-orb" style={{background:`radial-gradient(circle at 32% 28%,rgba(255,255,255,.7),${selected.colour} 34%,#121a2b 100%)`,boxShadow:`inset -16px -12px 24px rgba(0,0,0,.42),0 0 42px ${selected.colour}55`,transform:`scale(${Math.max(.45,Math.min(1.4,selected.radius/6371))})`}}/>
            <div className="solar-detail-title"><span>{t.select}</span><h3>{selected.name}</h3><small>{kindLabel(selected.kind)}</small></div>
          </div>
          <div className="solar-metrics">
            <div><Ruler size={16}/><span>{t.radius}</span><strong>{format(selected.radius,1)} km</strong></div>
            <div><Scale size={16}/><span>{t.mass}</span><strong>{format(selected.mass,3)} M⊕</strong><small>{t.earth}</small></div>
            <div><Orbit size={16}/><span>{t.distance}</span><strong>{format(selected.distance,3)} {t.au}</strong></div>
            <div><Timer size={16}/><span>{t.year}</span><strong>{format(selected.year,3)}</strong><small>{t.years}</small></div>
            <div><span className="solar-gravity-icon">g</span><span>{t.gravity}</span><strong>{format(selected.gravity,2)} m/s²</strong></div>
          </div>
          <div className="solar-fact"><span>{t.fact}</span><p>{selected.fact}</p></div>
          <a className="solar-source-link" href="https://ssd.jpl.nasa.gov/planets/phys_par.html" target="_blank" rel="noreferrer">{t.open} <ArrowUpRight size={14}/></a>
        </article>
      </div>
      <p className="solar-source-note">{t.source} <a href="https://solarsystem.nasa.gov/planet-compare/" target="_blank" rel="noreferrer">NASA Planet Compare</a>.</p>
    </section>
  );
}
