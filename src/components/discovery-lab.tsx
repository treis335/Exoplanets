"use client";

import { useState } from "react";
import { Activity, Check, CircleHelp, Eye, RadioTower, RotateCcw, Sparkles, Telescope } from "lucide-react";

type Language = "en" | "pt";
type Method = "transit" | "radial" | "imaging";

const lessons = {
  en: {
    kicker: "INTERACTIVE FIELD LAB",
    title: "How do we find a world we cannot see?",
    intro: "Astronomers rarely take a picture of an exoplanet. Instead, they look for tiny clues in the light arriving from distant stars.",
    tabs: [
      { id: "transit" as const, label: "Transit", icon: Activity },
      { id: "radial" as const, label: "Star wobble", icon: RadioTower },
      { id: "imaging" as const, label: "Direct imaging", icon: Eye },
    ],
    transitTitle: "Watch a tiny eclipse",
    transitText: "When a planet crosses in front of its star, the star appears very slightly dimmer. A repeating dip can reveal the planet's orbital period.",
    transitFact: "The dip is usually incredibly small. For a Jupiter-sized planet crossing a Sun-like star, it is roughly 1% of the star's light.",
    radialTitle: "Feel the planet's gravitational tug",
    radialText: "A planet and its star orbit a shared centre of mass. The star moves too — towards and away from us — changing the colour of its light by a tiny amount.",
    radialFact: "This is the Doppler effect: the same principle that changes the pitch of a passing ambulance, but measured in starlight.",
    imagingTitle: "Separate a planet from the glare",
    imagingText: "A telescope can sometimes block or reduce the star's glare and reveal a faint point of light nearby. This is especially useful for young, hot planets far from their stars.",
    imagingFact: "Direct images are difficult: a star can outshine its planet by millions or even billions of times.",
    labLabel: "What the signal tells us",
    transitSignal: "A repeating brightness dip",
    radialSignal: "A repeating shift in stellar motion",
    imagingSignal: "Light detected beside the star",
    quizTitle: "Quick knowledge check",
    quizQuestion: "Which method looks for a small, repeating drop in a star's brightness?",
    options: ["Radial velocity", "Transit", "Direct imaging"],
    correct: "Exactly. The transit method measures the small loss of starlight as a planet crosses in front of its star.",
    incorrect: "Not quite. Look for the method that measures a tiny dip in the star's brightness.",
    reset: "Try again",
    hint: "Choose a method above to explore its signal. Then answer the question.",
    footer: "The diagrams are simplified teaching models, not to scale.",
  },
  pt: {
    kicker: "LABORATÓRIO INTERATIVO",
    title: "Como descobrimos um mundo que não conseguimos ver?",
    intro: "Raramente os astrónomos conseguem fotografar um exoplaneta. Em vez disso, procuram pequenas pistas na luz que chega de estrelas distantes.",
    tabs: [
      { id: "transit" as const, label: "Trânsito", icon: Activity },
      { id: "radial" as const, label: "Movimento da estrela", icon: RadioTower },
      { id: "imaging" as const, label: "Imagem direta", icon: Eye },
    ],
    transitTitle: "Observa um pequeno eclipse",
    transitText: "Quando um planeta passa à frente da sua estrela, esta fica ligeiramente menos brilhante. Uma diminuição que se repete pode revelar o período orbital do planeta.",
    transitFact: "A diminuição é normalmente minúscula. Um planeta do tamanho de Júpiter a passar diante de uma estrela semelhante ao Sol reduz o brilho em cerca de 1%.",
    radialTitle: "Sente a atração gravitacional do planeta",
    radialText: "O planeta e a estrela orbitam um centro de massa comum. A estrela também se move — aproximando-se e afastando-se de nós — e a cor da sua luz muda ligeiramente.",
    radialFact: "É o efeito Doppler: o mesmo princípio que altera o som de uma ambulância em movimento, mas aplicado à luz das estrelas.",
    imagingTitle: "Distingue o planeta do brilho da estrela",
    imagingText: "Por vezes, um telescópio consegue bloquear ou reduzir o brilho da estrela e revelar um ponto de luz muito ténue nas proximidades. É especialmente útil para planetas jovens e quentes, longe das estrelas.",
    imagingFact: "A imagem direta é difícil: uma estrela pode ser milhões ou até milhares de milhões de vezes mais brilhante do que o planeta.",
    labLabel: "O que nos revela o sinal",
    transitSignal: "Uma diminuição repetida do brilho",
    radialSignal: "Uma alteração repetida no movimento da estrela",
    imagingSignal: "Luz detetada junto à estrela",
    quizTitle: "Vamos testar o que aprendeste",
    quizQuestion: "Que método procura uma pequena diminuição repetida no brilho de uma estrela?",
    options: ["Velocidade radial", "Trânsito", "Imagem direta"],
    correct: "Exatamente. O método dos trânsitos mede a pequena perda de luz quando um planeta passa à frente da estrela.",
    incorrect: "Ainda não. Procura o método que mede uma pequena diminuição no brilho da estrela.",
    reset: "Tentar novamente",
    hint: "Escolhe um método para explorar o respetivo sinal. Depois responde à pergunta.",
    footer: "Os diagramas são modelos didáticos simplificados e não estão à escala.",
  },
};

export default function DiscoveryLab({ language }: { language: Language }) {
  const [method, setMethod] = useState<Method>("transit");
  const [answer, setAnswer] = useState<number | null>(null);
  const t = lessons[language];
  const active = method === "transit"
    ? { title: t.transitTitle, text: t.transitText, fact: t.transitFact, signal: t.transitSignal }
    : method === "radial"
      ? { title: t.radialTitle, text: t.radialText, fact: t.radialFact, signal: t.radialSignal }
      : { title: t.imagingTitle, text: t.imagingText, fact: t.imagingFact, signal: t.imagingSignal };

  return (
    <section className="discovery-lab" aria-labelledby="discovery-lab-title">
      <div className="discovery-lab-heading">
        <div className="section-kicker"><Sparkles size={14} /> {t.kicker}</div>
        <h2 className="section-title" id="discovery-lab-title">{t.title}</h2>
        <p className="section-description">{t.intro}</p>
      </div>

      <div className="lab-tabs" role="tablist" aria-label={language === "pt" ? "Métodos de descoberta" : "Discovery methods"}>
        {t.tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={method === id}
            className={method === id ? "lab-tab is-active" : "lab-tab"} onClick={() => setMethod(id)}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="lab-experiment">
        <div className={`lab-visual lab-visual-${method}`} aria-label={active.signal} role="img">
          {method === "transit" && <>
            <div className="transit-star"><span /></div>
            <div className="transit-planet" />
            <div className="transit-orbit" />
            <div className="transit-beam" />
          </>}
          {method === "radial" && <>
            <div className="radial-star"><span /></div>
            <div className="radial-planet" />
            <div className="radial-orbit" />
            <div className="radial-arrows"><span>←</span><span>→</span></div>
          </>}
          {method === "imaging" && <>
            <div className="imaging-glare" />
            <div className="imaging-mask" />
            <div className="imaging-planet" />
            <div className="imaging-rays" />
          </>}
          <span className="lab-visual-caption">{active.signal}</span>
        </div>
        <div className="lab-explanation">
          <div className="lab-label"><Telescope size={14} /> {t.labLabel}</div>
          <h3>{active.title}</h3>
          <p>{active.text}</p>
          <div className="lab-fact"><Sparkles size={15} /><span>{active.fact}</span></div>
        </div>
      </div>

      <div className="lab-quiz">
        <div className="lab-quiz-heading"><CircleHelp size={17} /><div><span>{t.quizTitle}</span><strong>{t.quizQuestion}</strong></div></div>
        <div className="lab-options">
          {t.options.map((option, index) => (
            <button type="button" key={option} onClick={() => setAnswer(index)}
              className={answer === index ? (index === 1 ? "lab-option is-correct" : "lab-option is-wrong") : "lab-option"}
              aria-pressed={answer === index}>
              <span>{String.fromCharCode(65 + index)}</span>{option}
              {answer === index && (index === 1 ? <Check size={15} /> : <RotateCcw size={14} />)}
            </button>
          ))}
        </div>
        {answer !== null && <div className={answer === 1 ? "lab-feedback is-correct" : "lab-feedback is-wrong"} role="status">
          {answer === 1 ? t.correct : t.incorrect}
          {answer !== 1 && <button type="button" onClick={() => setAnswer(null)}>{t.reset}</button>}
        </div>}
        {answer === null && <p className="lab-hint">{t.hint}</p>}
      </div>
      <p className="lab-footnote">{t.footer}</p>
    </section>
  );
}
