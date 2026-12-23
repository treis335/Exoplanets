"use client";

import { useState } from "react";
import { Atom, BookOpen, CheckCircle2, GraduationCap, Microscope, Telescope } from "lucide-react";

type Language = "en" | "pt";
const lessons = {
  en: [
    { id:"exoplanets",level:"01 · FOUNDATIONS",title:"What is an exoplanet?",icon:"telescope",time:"5 min",intro:"A planet beyond our Solar System",body:"An exoplanet is a planet that orbits a star other than the Sun. Some are rocky, some are gas giants, and others have no close Solar System equivalent. We infer their properties from measurements — not from seeing their surfaces directly.",key:"A confirmed exoplanet is supported by evidence strong enough to be accepted as a planet by the scientific archive.",question:"What makes a planet an exoplanet?",answers:["It is outside the Milky Way","It orbits a star other than the Sun","It is larger than Jupiter"],correct:1,why:"The prefix exo means outside: an exoplanet orbits a star beyond our own Solar System." },
    { id:"detection",level:"02 · OBSERVATIONAL SCIENCE",title:"How do we find distant worlds?",icon:"microscope",time:"7 min",intro:"Discover the transit and radial-velocity methods",body:"In the transit method, a planet passing in front of its star causes a tiny, repeating dip in brightness. In the radial-velocity method, a planet's gravity makes its star move slightly towards and away from us, shifting the star's spectrum. Different methods reveal different properties.",key:"A transit can constrain a planet's radius; radial velocity can constrain its minimum mass. Combining methods is especially powerful.",question:"What does a transit signal measure most directly?",answers:["A small dip in the star's brightness","The planet's surface temperature","The colour of the planet"],correct:0,why:"A transit is detected as a small decrease in the light received from the star." },
    { id:"habitability",level:"03 · PLANETARY ENVIRONMENTS",title:"Could a world be habitable?",icon:"atom",time:"8 min",intro:"Understand the habitable zone — and its limits",body:"The habitable zone is the range of distances where a planet could, under suitable atmospheric conditions, maintain liquid water on its surface. It does not mean life is present. Atmosphere, magnetic environment, geology, stellar activity and many other factors matter.",key:"Being in the habitable zone is not proof that a planet is habitable, and certainly not proof of life.",question:"Does being in the habitable zone prove a planet has life?",answers:["Yes, always","Only if it is Earth-sized","No — it only describes a possible range for liquid surface water"],correct:2,why:"The habitable zone is a useful first filter, not a life detector. We need much more evidence to assess habitability." },
  ],
  pt: [
    { id:"exoplanets",level:"01 · FUNDAMENTOS",title:"O que é um exoplaneta?",icon:"telescope",time:"5 min",intro:"Um planeta para lá do nosso Sistema Solar",body:"Um exoplaneta é um planeta que orbita uma estrela diferente do Sol. Alguns são rochosos, outros são gigantes gasosos e há mundos sem equivalente próximo no Sistema Solar. Inferimos as suas propriedades através de medições — não por observar diretamente as suas superfícies.",key:"Um exoplaneta confirmado tem evidência suficientemente sólida para ser aceite como planeta pelo arquivo científico.",question:"O que torna um planeta num exoplaneta?",answers:["Está fora da Via Láctea","Orbita uma estrela diferente do Sol","É maior do que Júpiter"],correct:1,why:"O prefixo exo significa exterior: um exoplaneta orbita uma estrela fora do nosso Sistema Solar." },
    { id:"detection",level:"02 · CIÊNCIA OBSERVACIONAL",title:"Como encontramos mundos distantes?",icon:"microscope",time:"7 min",intro:"Descobre os métodos de trânsito e velocidade radial",body:"No método de trânsito, a passagem de um planeta à frente da estrela provoca uma pequena diminuição repetida do brilho. No método da velocidade radial, a gravidade do planeta faz a estrela oscilar ligeiramente na nossa direção e na direção oposta, alterando o seu espectro. Métodos diferentes revelam propriedades diferentes.",key:"Um trânsito permite estimar o raio do planeta; a velocidade radial permite estimar a sua massa mínima. A combinação dos métodos é especialmente poderosa.",question:"O que mede mais diretamente um sinal de trânsito?",answers:["Uma pequena diminuição do brilho da estrela","A temperatura da superfície do planeta","A cor do planeta"],correct:0,why:"Um trânsito é detetado como uma pequena diminuição da luz que recebemos da estrela." },
    { id:"habitability",level:"03 · AMBIENTES PLANETÁRIOS",title:"Poderá um mundo ser habitável?",icon:"atom",time:"8 min",intro:"Compreende a zona habitável — e os seus limites",body:"A zona habitável é a faixa de distâncias onde um planeta poderá, com condições atmosféricas adequadas, manter água líquida à superfície. Não significa que exista vida. A atmosfera, o ambiente magnético, a geologia, a atividade estelar e muitos outros fatores são importantes.",key:"Estar na zona habitável não prova que um planeta seja habitável, muito menos que tenha vida.",question:"Estar na zona habitável prova que um planeta tem vida?",answers:["Sim, sempre","Apenas se tiver o tamanho da Terra","Não — apenas descreve uma faixa possível para água líquida à superfície"],correct:2,why:"A zona habitável é um primeiro critério, não um detetor de vida. É necessária muito mais evidência para avaliar a habitabilidade." },
  ]
} as const;

export default function ScienceAcademy({ language }: { language: Language }) {
  const [activeId,setActiveId] = useState("exoplanets");
  const [answers,setAnswers] = useState<Record<string,number>>({});
  const [checked,setChecked] = useState(false);
  const t = lessons[language];
  const active = t.find((lesson) => lesson.id === activeId) ?? t[0];
  const icon = active.icon === "telescope" ? <Telescope size={19}/> : active.icon === "microscope" ? <Microscope size={19}/> : <Atom size={19}/>;
  const correct = answers[active.id] === active.correct;
  return (
    <section className="science-academy" id="academy" aria-labelledby="academy-title">
      <div className="academy-heading">
        <div className="section-kicker"><GraduationCap size={14}/>{language === "pt" ? "Aprender · experimentar · investigar" : "Learn · experiment · investigate"}</div>
        <h2 className="section-title" id="academy-title">{language === "pt" ? "Academia de Ciências Espaciais" : "Space Science Academy"}</h2>
        <p className="section-description">{language === "pt" ? "Uma escola aberta do Universo: aprende os conceitos, testa o que compreendeste e segue a evidência científica." : "An open school of the Universe: learn the concepts, test your understanding and follow the scientific evidence."}</p>
      </div>
      <div className="academy-layout">
        <div className="academy-path">
          {t.map((lesson,index) => <button key={lesson.id} type="button" className={activeId === lesson.id ? "academy-lesson is-active" : "academy-lesson"} onClick={() => {setActiveId(lesson.id);setChecked(false);}}>
            <span className="academy-lesson-number">0{index+1}</span><span className="academy-lesson-copy"><small>{lesson.level}</small><strong>{lesson.title}</strong><em>{lesson.time}</em></span>
            {answers[lesson.id] === lessons.en[index].correct && <CheckCircle2 size={17}/>}
          </button>)}
        </div>
        <article className="academy-study">
          <div className="academy-study-top"><span>{icon}</span><small>{active.level} · {active.time}</small></div>
          <h3>{active.title}</h3><p className="academy-intro">{active.intro}</p><p>{active.body}</p>
          <div className="academy-key"><strong>{language === "pt" ? "Ideia essencial" : "Key idea"}</strong><p>{active.key}</p></div>
          <div className="academy-quiz">
            <span>{language === "pt" ? "Verifica o que aprendeste" : "Check your understanding"}</span><strong>{active.question}</strong>
            <div className="academy-options">{active.answers.map((answer,index) => <button type="button" key={answer} className={answers[active.id] === index ? "is-selected" : ""} onClick={() => {setAnswers((current)=>({...current,[active.id]:index}));setChecked(false);}} aria-pressed={answers[active.id] === index}>{String.fromCharCode(65+index)}. {answer}</button>)}</div>
            <button type="button" className="academy-check" disabled={answers[active.id] === undefined} onClick={()=>setChecked(true)}>{language === "pt" ? "Verificar resposta" : "Check answer"}</button>
            {checked && <p className={correct ? "academy-feedback is-correct" : "academy-feedback"}>{correct ? (language === "pt" ? "Correto!" : "Correct!") : (language === "pt" ? "Ainda não. " : "Not quite. ")}{active.why}</p>}
          </div>
        </article>
      </div>
      <div className="academy-research-note"><BookOpen size={16}/><p>{language === "pt" ? "Princípio científico: distinguimos sempre observações, medições, modelos e hipóteses. Uma ilustração não é uma fotografia; uma possibilidade não é uma descoberta." : "Scientific principle: we always distinguish observations, measurements, models and hypotheses. An illustration is not a photograph; a possibility is not a discovery."}</p></div>
    </section>
  );
}
