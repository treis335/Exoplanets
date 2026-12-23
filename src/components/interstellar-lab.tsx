"use client";

import { useState } from "react";
import InterstellarVoyage from "@/components/interstellar-voyage";
import { ArrowRight, Gauge, Lightbulb, Rocket } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Language = "en" | "pt";
type Props = { planet: Exoplanet | null; language: Language };
type TravelMode = "light" | "fast" | "voyager";

const copy = {
  en: {
    kicker: "Across the stars", title: "How far is another star?",
    intro: "Turn the measured distance to this planet’s host star into a journey you can understand. Choose a travel speed and compare the scale.",
    target: "Your destination", distance: "Distance from Earth", lightTime: "Journey time",
    choose: "Imagine travelling at…", light: "Speed of light", fast: "10% light speed", voyagerSpeed: "Voyager 1 speed",
    years: "years", days: "days", hours: "hours", unavailable: "Distance is not available in the selected archive record.",
    explanation: "Even light needs time to cross interstellar space. The light we observe from this system began its journey years ago.",
    caveat: "A scale experiment, not a mission forecast. Speeds are idealised constants: 10% of light speed is hypothetical; Voyager 1 is represented by approximately 17 km/s; aircraft by approximately 900 km/h. Acceleration, deceleration, navigation, shielding and propulsion constraints are not modelled.",
    distanceUnit: "light-years", speed: "Travel speed", comparison: "Same distance, very different journeys",
    plane: "Commercial aircraft", voyagerName: "Voyager 1", fraction: "Hypothetical 0.1c",
    source: "Distance: NASA Exoplanet Archive · sy_dist (parsecs). Conversion: 1 pc ≈ 3.26156 light-years.",
    select: "Select a planet in the catalogue to begin."
  },
  pt: {
    kicker: "Entre as estrelas", title: "A que distância fica outra estrela?",
    intro: "Transforma a distância medida até à estrela deste planeta numa viagem que possas compreender. Escolhe uma velocidade e compara as escalas.",
    target: "Destino", distance: "Distância à Terra", lightTime: "Tempo de viagem",
    choose: "Imagina viajar a…", light: "Velocidade da luz", fast: "10% da velocidade da luz", voyagerSpeed: "Velocidade da Voyager 1",
    years: "anos", days: "dias", hours: "horas", unavailable: "A distância não está disponível no registo selecionado do arquivo.",
    explanation: "Até a luz precisa de tempo para atravessar o espaço interestelar. A luz que observamos deste sistema começou a viagem há vários anos.",
    caveat: "Experiência de escala, não uma previsão de missão. As velocidades são constantes idealizadas: 10% da velocidade da luz é hipotético; a Voyager 1 é representada por aproximadamente 17 km/s; um avião comercial por aproximadamente 900 km/h. Não são modeladas a aceleração, desaceleração, navegação, proteção ou limitações de propulsão.",
    distanceUnit: "anos-luz", speed: "Velocidade de viagem", comparison: "A mesma distância, viagens muito diferentes",
    plane: "Avião comercial", voyagerName: "Voyager 1", fraction: "Hipotético 0,1c",
    source: "Distância: NASA Exoplanet Archive · sy_dist (parsecs). Conversão: 1 pc ≈ 3,26156 anos-luz.",
    select: "Seleciona um planeta no catálogo para começar."
  }
} as const;

const LIGHT_YEAR_KM = 9.460730472e12;
const LIGHT_SPEED_KM_S = 299792.458;
const PARSEC_TO_LIGHT_YEAR = 3.26156;

function duration(years: number, language: Language) {
  if (!Number.isFinite(years)) return "—";
  if (years >= 1) return `${years.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: years >= 100 ? 0 : 1 })} ${language === "pt" ? "anos" : "years"}`;
  const days = years * 365.25;
  if (days >= 1) return `${days.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: 1 })} ${language === "pt" ? "dias" : "days"}`;
  return `${(days * 24).toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: 1 })} ${language === "pt" ? "horas" : "hours"}`;
}

export default function InterstellarLab({ planet, language }: Props) {
  const t = copy[language];
  const [mode, setMode] = useState<TravelMode>("light");
  const distancePc = planet?.sy_dist;
  const distanceLy = typeof distancePc === "number" && distancePc > 0 ? distancePc * PARSEC_TO_LIGHT_YEAR : null;
  const distanceKm = distanceLy == null ? null : distanceLy * LIGHT_YEAR_KM;
  const speeds = { light: LIGHT_SPEED_KM_S, fast: LIGHT_SPEED_KM_S * 0.1, voyager: 17 };
  const selectedSpeed = speeds[mode];
  const travelYears = distanceKm == null ? null : distanceKm / (selectedSpeed * 60 * 60 * 24 * 365.25);
  const scaleSteps = [
    { label: language === "pt" ? "Terra → Lua" : "Earth → Moon", time: language === "pt" ? "1,28 segundos" : "1.28 seconds", detail: language === "pt" ? "A luz atravessa esta distância num instante" : "Light crosses this distance in an instant" },
    { label: language === "pt" ? "Terra → Sol" : "Earth → Sun", time: language === "pt" ? "8 min 19 s" : "8 min 19 sec", detail: language === "pt" ? "A luz solar demora pouco mais de 8 minutos a chegar" : "Sunlight takes just over 8 minutes to arrive" },
    { label: language === "pt" ? "Um ano-luz" : "One light-year", time: language === "pt" ? "1 ano" : "1 year", detail: language === "pt" ? "A distância que a luz percorre num ano" : "The distance light travels in one year" },
  ];
  const observedLightTime = duration(distanceLy ?? 0, language);
  const options: { id: TravelMode; label: string; icon: typeof Rocket }[] = [
    { id: "light", label: t.light, icon: Lightbulb },
    { id: "fast", label: t.fast, icon: Rocket },
    { id: "voyager", label: t.voyagerSpeed, icon: Gauge },
  ];
  const comparisons = [
    { id: "plane", label: t.plane, speed: 900 / 3600 },
    { id: "voyager", label: t.voyagerName, speed: 17 },
    { id: "fraction", label: t.fraction, speed: LIGHT_SPEED_KM_S * 0.1 },
  ];
  return (
    <section className="interstellar-lab" aria-labelledby="interstellar-lab-title">
      <div className="interstellar-heading">
        <div className="section-kicker"><Rocket size={14} /> {t.kicker}</div>
        <h2 className="section-title" id="interstellar-lab-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>
      {!planet ? <div className="interstellar-empty">{t.select}</div> : distanceLy == null ? (
        <div className="interstellar-empty">{t.unavailable}</div>
      ) : (
        <>
          <div className="interstellar-destination">
            <div className="interstellar-destination-orb" aria-hidden="true"><span /></div>
            <div className="interstellar-destination-copy">
              <span>{t.target}</span><strong>{planet.hostname ?? planet.pl_name}</strong>
              <small>{planet.pl_name}</small>
            </div>
            <div className="interstellar-distance">
              <span>{t.distance}</span><strong>{distanceLy.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: 2 })}</strong>
              <small>{t.distanceUnit}</small>
            </div>
          </div>
          <InterstellarVoyage planet={planet} distanceLy={distanceLy} language={language} />
          <div className="interstellar-journey" aria-label={language === "pt" ? "Diagrama esquemático da viagem da luz até à estrela" : "Schematic diagram of light travelling to the star"}>
            <div className="interstellar-journey-top">
              <span>{language === "pt" ? "A viagem da luz" : "The journey of light"}</span>
              <strong>{language === "pt" ? `A luz partiu há ${observedLightTime}` : `The light left ${observedLightTime} ago`}</strong>
            </div>
            <div className="interstellar-route">
              <div className="interstellar-route-star" aria-hidden="true"><i /></div>
              <div className="interstellar-route-line"><i /></div>
              <div className="interstellar-route-planet" aria-hidden="true"><i /></div>
            </div>
            <div className="interstellar-route-labels">
              <span>{language === "pt" ? "Estrela distante" : "Distant star"}</span>
              <span>{language === "pt" ? "Nós, na Terra" : "Us, on Earth"}</span>
            </div>
            <p>{language === "pt" ? "O diagrama é ilustrativo e não está à escala. A distância apresentada vem do registo selecionado no arquivo NASA." : "This diagram is illustrative and not to scale. The displayed distance comes from the selected NASA archive record."}</p>
          </div>
          <div className="interstellar-scale">
            <div className="interstellar-choice-heading"><span>{language === "pt" ? "Compreender a escala" : "Putting the scale into perspective"}</span></div>
            <div className="interstellar-scale-grid">
              {scaleSteps.map((step) => <div key={step.label}><span>{step.label}</span><strong>{step.time}</strong><small>{step.detail}</small></div>)}
              <div className="interstellar-scale-destination"><span>{language === "pt" ? "Este destino" : "This destination"}</span><strong>{observedLightTime}</strong><small>{language === "pt" ? "Tempo que a luz demora a chegar até nós" : "How long its light takes to reach us"}</small></div>
            </div>
          </div>
          <div className="interstellar-calculator">
            <div className="interstellar-choice-heading"><span>{t.choose}</span><strong>{t.speed}</strong></div>
            <div className="interstellar-modes" role="group" aria-label={t.choose}>
              {options.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" className={mode === id ? "interstellar-mode is-active" : "interstellar-mode"}
                  onClick={() => setMode(id)} aria-pressed={mode === id}>
                  <Icon size={15} /><span>{label}</span>
                </button>
              ))}
            </div>
            <div className="interstellar-result">
              <div><span>{t.lightTime}</span><strong>{duration(travelYears ?? 0, language)}</strong></div>
              <p>{t.explanation}</p>
            </div>
          </div>
          <div className="interstellar-comparison">
            <div className="interstellar-choice-heading"><span>{t.comparison}</span></div>
            <div className="interstellar-comparison-grid">
              {comparisons.map((item) => {
                const years = distanceKm! / (item.speed * 60 * 60 * 24 * 365.25);
                return <div key={item.id}><span>{item.label}</span><strong>{duration(years, language)}</strong></div>;
              })}
            </div>
          </div>
          <div className="interstellar-caveat"><ArrowRight size={14} /><p>{t.caveat}</p></div>
          <div className="interstellar-source">{t.source}</div>
        </>
      )}
    </section>
  );
}
