"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Atom, BookOpen, ChevronRight, Database, Globe, Languages, Target,
  ChevronDown, Orbit, Search, ScanLine, SlidersHorizontal, Sparkles, X,
} from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";
import StellarSystemDirectory from "@/components/stellar-system-directory";
import ScienceAcademy from "@/components/science-academy";
import MissionControl from "@/components/mission-control";
import ScientificWorkbench from "@/components/scientific-workbench";
import SystemAtlas from "@/components/system-atlas";
import DiscoveryLab from "@/components/discovery-lab";
import PlanetComparison from "@/components/planet-comparison";
import InterstellarLab from "@/components/interstellar-lab";
import ExoplanetEuExplorer from "@/components/exoplanet-eu-explorer";
import CatalogueCrosscheck from "@/components/catalogue-crosscheck";

const UniverseScene = dynamic(() => import("@/components/universe-scene"), { ssr: false });
type Language = "en" | "pt";
type View = "explore" | "systems" | "science" | "tools" | "data" | "academy" | "missions" | "codex";

const labels = {
  en: {
    explore:"Explore", systems:"Star systems", science:"Science", tools:"Tools", data:"Data vault", academy:"Academy",
    connected:"ARCHIVE CONNECTED", connecting:"CONNECTING TO ARCHIVE", unavailable:"ARCHIVE UNAVAILABLE",
    title:"The universe is yours to explore.", subtitle:"Choose a world. Enter its system. Follow the science.",
    search:"Search 6,429 confirmed worlds…", selected:"SELECTED WORLD", host:"HOST STAR", distance:"DISTANCE",
    radius:"RADIUS", period:"ORBITAL PERIOD", pc:"pc", days:"days", confirmed:"NASA CONFIRMED",
    drag:"DRAG TO ROTATE · SCROLL TO TRAVEL", inspect:"Open scientific profile", worlds:"worlds in archive",
    loading:"Loading the star map", loadingMore:"Mapping more worlds…", allSystems:"Browse all star systems",
    mission:"YOUR NEXT DISCOVERY", missionText:"There are thousands of worlds waiting. Pick one and start exploring.",
    searchResults:"SEARCH RESULTS", noResults:"No matching worlds found", clear:"Clear search",
    scienceIntro:"Go beyond the image. Explore published measurements, methods, system architecture and scientific evidence.",
    toolsIntro:"A compact mission toolkit for comparing worlds, testing discovery methods and understanding interstellar distances.",
    dataIntro:"Explore independent scientific catalogues. Values remain attached to their source; differences are never silently merged.",
    academyIntro:"Learn astronomy through short lessons, interactive questions and exploration missions.",
    nasa:"NASA EXOPLANET ARCHIVE", eu:"EXOPLANET.EU", provenance:"SOURCE & PROVENANCE",
    note:"Planet visuals are illustrative. Scientific values retain their published units and source context.",
    back:"Back to universe", language:"Language", menu:"Navigation",
  },
  pt: {
    explore:"Explorar", systems:"Sistemas", science:"Ciência", tools:"Ferramentas", data:"Dados", academy:"Academia",
    connected:"ARQUIVO LIGADO", connecting:"A LIGAR AO ARQUIVO", unavailable:"ARQUIVO INDISPONÍVEL",
    title:"O Universo está à tua espera.", subtitle:"Escolhe um mundo. Entra no seu sistema. Segue a ciência.",
    search:"Pesquisar 6.429 mundos confirmados…", selected:"MUNDO SELECIONADO", host:"ESTRELA HOSPEDEIRA", distance:"DISTÂNCIA",
    radius:"RAIO", period:"PERÍODO ORBITAL", pc:"pc", days:"dias", confirmed:"CONFIRMADO PELA NASA",
    drag:"ARRASTA PARA RODAR · DESLIZA PARA VIAJAR", inspect:"Abrir perfil científico", worlds:"mundos no arquivo",
    loading:"A carregar o mapa estelar", loadingMore:"A mapear mais mundos…", allSystems:"Explorar todos os sistemas",
    mission:"A TUA PRÓXIMA DESCOBERTA", missionText:"Há milhares de mundos à tua espera. Escolhe um e começa a explorar.",
    searchResults:"RESULTADOS DA PESQUISA", noResults:"Não foram encontrados mundos", clear:"Limpar pesquisa",
    scienceIntro:"Vai além da imagem. Explora medições publicadas, métodos, arquitetura dos sistemas e evidência científica.",
    toolsIntro:"Um conjunto de instrumentos para comparar mundos, testar métodos de descoberta e compreender distâncias interestelares.",
    dataIntro:"Explora catálogos científicos independentes. Os valores mantêm a sua fonte; as diferenças nunca são fundidas silenciosamente.",
    academyIntro:"Aprende astronomia com lições curtas, perguntas interativas e missões de exploração.",
    nasa:"ARQUIVO DE EXOPLANETAS NASA", eu:"EXOPLANET.EU", provenance:"FONTE E PROVENIÊNCIA",
    note:"As imagens dos planetas são ilustrativas. Os valores científicos mantêm as unidades e o contexto da publicação original.",
    back:"Voltar ao Universo", language:"Idioma", menu:"Navegação",
  },
};

function metric(value: number | undefined, language: Language, digits = 2) {
  return typeof value === "number" && Number.isFinite(value) ? value.toLocaleString(language === "pt" ? "pt-PT" : "en-US", { maximumFractionDigits: digits }) : "—";
}

export default function GalacticObservatory({ language, onLanguage, planets, selected, onSelect, loading, loadingMore, error, total }: {
  language: Language;
  onLanguage: (language: Language) => void;
  planets: Exoplanet[];
  selected: Exoplanet | null;
  onSelect: (planet: Exoplanet) => void;
  loading: boolean;
  loadingMore: boolean;
  error: string;
  total: number;
}) {
  const [view, setView] = useState<View>("explore");
  const [moreOpen, setMoreOpen] = useState(false);
  const moreWrapRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const [activeOverlay, setActiveOverlay] = useState<"none" | "expedition" | "search" | "world" | "systems">("none");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [visitedHosts, setVisitedHosts] = useState<string[]>([]);
  const [progressReady, setProgressReady] = useState(false);
  const [scienceVisited, setScienceVisited] = useState(false);
  const [multiSystemVisited, setMultiSystemVisited] = useState(false);
  const [methodDiscovered, setMethodDiscovered] = useState(false);
  const [discoveredPlanets, setDiscoveredPlanets] = useState<string[]>([]);
  const [scannedPlanets, setScannedPlanets] = useState<string[]>([]);
  const [scanReady, setScanReady] = useState(false);
  const [scanningPlanet, setScanningPlanet] = useState<string | null>(null);
  const scanTimer = useRef<number | null>(null);
  const [flightGuideOpen, setFlightGuideOpen] = useState(false);
  const [flightGuideReady, setFlightGuideReady] = useState(false);
  const [codexReady, setCodexReady] = useState(false);
  const [codexFilter, setCodexFilter] = useState<"all" | "discovered">("discovered");
  const [codexLimit, setCodexLimit] = useState(24);
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !moreWrapRef.current?.contains(event.target)) setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen]);

  const t = labels[language];
  const missionChecks = [visitedHosts.length > 0, scienceVisited, multiSystemVisited, methodDiscovered, scannedPlanets.length > 0];
  const completedMissions = missionChecks.filter(Boolean).length;
  const flightGuideStep = !selected ? 0 : !scannedPlanets.includes(selected.pl_name) ? 1 : !scienceVisited ? 2 : 3;
  const codexEntries = useMemo(() => planets.filter((planet) => codexFilter === "all" || discoveredPlanets.includes(planet.pl_name)), [planets, discoveredPlanets, codexFilter]);
  const visibleCodexEntries = codexEntries.slice(0, codexLimit);
  const expeditionXp = visitedHosts.length * 120 + discoveredPlanets.length * 20 + scannedPlanets.length * 35 + completedMissions * 80;
  const expeditionLevel = Math.floor(expeditionXp / 360) + 1;
  const levelProgress = (expeditionXp % 360) / 360 * 100;
  const expeditionRank = expeditionLevel >= 6 ? (language === "pt" ? "CARTÓGRAFO CÓSMICO" : "COSMIC CARTOGRAPHER") : expeditionLevel >= 4 ? (language === "pt" ? "PIONEIRO ESTELAR" : "STELLAR PIONEER") : expeditionLevel >= 2 ? (language === "pt" ? "NAVEGADOR" : "STAR NAVIGATOR") : (language === "pt" ? "CADETE ESPACIAL" : "SPACE CADET");

  useEffect(() => {
    try { setFlightGuideOpen(window.localStorage.getItem("exo-flight-guide-v1") !== "closed"); }
    catch { setFlightGuideOpen(true); }
    setFlightGuideReady(true);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("exo-expedition-hosts-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setVisitedHosts(parsed.filter((value): value is string => typeof value === "string").slice(0, 500));
      }
    } catch { /* Start a fresh expedition if local progress is unavailable. */ }
    setProgressReady(true);
  }, []);

  useEffect(() => {
    if (!progressReady) return;
    try { window.localStorage.setItem("exo-expedition-hosts-v1", JSON.stringify(visitedHosts)); } catch { /* Keep progress for this session. */ }
  }, [visitedHosts, progressReady]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("exo-discovery-codex-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setDiscoveredPlanets(parsed.filter((value): value is string => typeof value === "string").slice(0, 1000));
      }
    } catch { /* Start with an empty discovery collection. */ }
    setCodexReady(true);
  }, []);

  useEffect(() => () => { if (scanTimer.current !== null) window.clearTimeout(scanTimer.current); }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("exo-scanned-worlds-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setScannedPlanets(parsed.filter((value): value is string => typeof value === "string").slice(0, 1000));
      }
    } catch { /* Start with an empty scan archive. */ }
    setScanReady(true);
  }, []);

  useEffect(() => {
    if (!scanReady) return;
    try { window.localStorage.setItem("exo-scanned-worlds-v1", JSON.stringify(scannedPlanets)); } catch { /* Keep scan progress in memory. */ }
  }, [scannedPlanets, scanReady]);

  useEffect(() => {
    if (!codexReady) return;
    try { window.localStorage.setItem("exo-discovery-codex-v1", JSON.stringify(discoveredPlanets)); } catch { /* Keep discoveries in memory. */ }
  }, [discoveredPlanets, codexReady]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("exo-expedition-missions-v1");
      if (saved) {
        const parsed = JSON.parse(saved) as { science?: boolean; multiSystem?: boolean; method?: boolean };
        setScienceVisited(parsed.science === true);
        setMultiSystemVisited(parsed.multiSystem === true);
        setMethodDiscovered(parsed.method === true);
      }
    } catch { /* Mission progress remains available for this session. */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("exo-expedition-missions-v1", JSON.stringify({ science: scienceVisited, multiSystem: multiSystemVisited, method: methodDiscovered }));
    } catch { /* Keep mission progress in memory if storage is unavailable. */ }
  }, [scienceVisited, multiSystemVisited, methodDiscovered]);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return [];
    return planets.filter((p) => p.pl_name.toLocaleLowerCase().includes(q) || (p.hostname ?? "").toLocaleLowerCase().includes(q)).slice(0, 8);
  }, [planets, query]);

  const systemPlanets = useMemo(() => {
    if (!selected?.hostname) return [];
    return planets.filter((p) => p.hostname === selected.hostname).slice(0, 9);
  }, [planets, selected]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setView("explore");
        setSearchOpen(true);
        window.setTimeout(() => document.getElementById("galaxy-search")?.focus(), 0);
      }
      if (event.key === "Escape") { setSearchOpen(false); setQuery(""); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nav: { id: View; label: string; icon: typeof Orbit; hint: string }[] = [
    { id:"explore", label:t.explore, icon:Globe, hint:"01" },
    { id:"systems", label:t.systems, icon:Orbit, hint:"02" },
    { id:"science", label:t.science, icon:Atom, hint:"03" },
    { id:"tools", label:t.tools, icon:SlidersHorizontal, hint:"04" },
    { id:"data", label:t.data, icon:Database, hint:"05" },
    { id:"academy", label:t.academy, icon:BookOpen, hint:"06" },
    { id:"missions", label:language === "pt" ? "Missões" : "Missions", icon:Target, hint:"07" },
    { id:"codex", label:language === "pt" ? "Coleção" : "Collection", icon:Sparkles, hint:"08" },
  ];
  const primaryNav = nav.filter((item) => ["explore", "systems", "missions", "codex"].includes(item.id));
  const secondaryNav = nav.filter((item) => ["science", "tools", "data", "academy"].includes(item.id));

  const selectPlanet = (planet: Exoplanet) => {
    onSelect(planet);
    if (planet.hostname) {
      setVisitedHosts((current) => current.includes(planet.hostname!) ? current : [...current, planet.hostname!]);
      if (planets.filter((item) => item.hostname === planet.hostname).length > 1) setMultiSystemVisited(true);
    }
    if (planet.discoverymethod) setMethodDiscovered(true);
    setDiscoveredPlanets((current) => current.includes(planet.pl_name) ? current : [...current, planet.pl_name]);
    setActiveOverlay("none");
    setView("explore");
    setSearchOpen(false);
    setQuery("");
  };

  return (
    <main className="galaxy-app">
      <header className="galaxy-topbar">
        <button className="galaxy-brand" onClick={() => setView("explore")} aria-label="Exoplanets home">
          <span className="galaxy-brand-symbol"><Orbit size={19}/></span>
          <span>EXO<span>PLANETS</span><small>THE GALACTIC OBSERVATORY</small></span>
        </button>
        <div className="galaxy-top-center"><span className={error ? "status-pip is-offline" : "status-pip"}/>{error ? t.unavailable : loading ? t.connecting : t.connected}</div>
        <div className="galaxy-top-actions">
          <span className="galaxy-world-count">{total.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} {t.worlds}</span>
          <div className="galaxy-language"><Languages size={15}/><button onClick={() => onLanguage("en")} aria-pressed={language === "en"}>EN</button><span>/</span><button onClick={() => onLanguage("pt")} aria-pressed={language === "pt"}>PT</button></div>
        </div>
      </header>

      <aside className="galaxy-rail" aria-label={t.menu}>
        <div className="rail-caption">{language === "pt" ? "MISSÃO" : "MISSION"}</div>
        {primaryNav.map((item) => {
          const Icon = item.icon;
          return <button key={item.id} className={view === item.id ? "rail-link is-active" : "rail-link"} onClick={() => { setView(item.id); setSearchOpen(false); setMoreOpen(false); }} title={item.label}>
            <Icon size={19}/><span>{item.label}</span>
          </button>;
        })}
        <div className="rail-more-wrap" ref={moreWrapRef}>
          <button ref={moreTriggerRef} type="button" className={secondaryNav.some((item) => item.id === view) ? "rail-link rail-more is-active" : "rail-link rail-more"} onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen} aria-controls="galaxy-more-menu" aria-haspopup="menu">
            <SlidersHorizontal size={19}/><span>{language === "pt" ? "Mais" : "More"}</span><ChevronDown size={12}/>
          </button>
          {moreOpen && <button type="button" className="rail-menu-backdrop" aria-label={language === "pt" ? "Fechar navegação" : "Close navigation"} onClick={() => setMoreOpen(false)} />}
          {moreOpen && <div id="galaxy-more-menu" className="rail-more-menu" role="menu" aria-label={language === "pt" ? "Navegação do observatório" : "Observatory navigation"}>
            <div className="rail-menu-header">
              <div><small>{language === "pt" ? "CENTRO DE COMANDO" : "COMMAND CENTRE"}</small><strong>{language === "pt" ? "Explorar o observatório" : "Explore the observatory"}</strong></div>
              <button type="button" aria-label={language === "pt" ? "Fechar menu" : "Close menu"} onClick={() => { setMoreOpen(false); moreTriggerRef.current?.focus(); }}><X size={17}/></button>
            </div>
            <div className="rail-menu-group" role="group" aria-label={language === "pt" ? "Aprender" : "Learn"}>
              <div className="rail-menu-heading">{language === "pt" ? "APRENDER" : "LEARN"}</div>
              {secondaryNav.filter((item) => ["science","academy"].includes(item.id)).map((item) => { const Icon = item.icon; return <button type="button" role="menuitem" key={item.id} className={view === item.id ? "is-active" : ""} onClick={() => { setView(item.id); setMoreOpen(false); setSearchOpen(false); }}><Icon size={17}/><span>{item.label}</span>{view === item.id && <span className="rail-menu-current">{language === "pt" ? "ATUAL" : "CURRENT"}</span>}</button>; })}
            </div>
            <div className="rail-menu-group" role="group" aria-label={language === "pt" ? "Explorar dados" : "Research"}>
              <div className="rail-menu-heading">{language === "pt" ? "EXPLORAR DADOS" : "RESEARCH"}</div>
              {secondaryNav.filter((item) => ["tools","data"].includes(item.id)).map((item) => { const Icon = item.icon; return <button type="button" role="menuitem" key={item.id} className={view === item.id ? "is-active" : ""} onClick={() => { setView(item.id); setMoreOpen(false); setSearchOpen(false); }}><Icon size={17}/><span>{item.label}</span>{view === item.id && <span className="rail-menu-current">{language === "pt" ? "ATUAL" : "CURRENT"}</span>}</button>; })}
            </div>
          </div>}
        </div>
        <div className="rail-bottom"><Sparkles size={16}/><span>EXPLORE<br/>BEYOND</span></div>
      </aside>

      {view === "explore" ? (
        <section className="galaxy-explorer">
          <div className="galaxy-cosmos"><UniverseScene planet={selected} planets={planets} visitedHosts={visitedHosts} language={language} onSelect={selectPlanet}/></div>
          <div className="cosmos-vignette"/>
          <div className="scene-tools-launcher" role="group" aria-label={language === "pt" ? "Painéis da exploração" : "Exploration panels"}>
            <button type="button" className={activeOverlay === "search" ? "is-active" : ""} onClick={() => setActiveOverlay(activeOverlay === "search" ? "none" : "search")} aria-expanded={activeOverlay === "search"}><Search size={15}/><span>{language === "pt" ? "Pesquisar" : "Search"}</span></button>
            <button type="button" className={activeOverlay === "world" ? "is-active" : ""} onClick={() => setActiveOverlay(activeOverlay === "world" ? "none" : "world")} aria-expanded={activeOverlay === "world"}><Orbit size={15}/><span>{language === "pt" ? "Mundo" : "World"}</span></button>
            <button type="button" className={activeOverlay === "systems" ? "is-active" : ""} onClick={() => setActiveOverlay(activeOverlay === "systems" ? "none" : "systems")} aria-expanded={activeOverlay === "systems"}><Sparkles size={15}/><span>{language === "pt" ? "Sistema" : "System"}</span></button>
            <button type="button" className={activeOverlay === "expedition" ? "is-active" : ""} onClick={() => setActiveOverlay(activeOverlay === "expedition" ? "none" : "expedition")} aria-expanded={activeOverlay === "expedition"}><Target size={15}/><span>{language === "pt" ? "Expedição" : "Expedition"}</span></button>
            <button type="button" onClick={() => setView("systems")}><Globe size={15}/><span>{language === "pt" ? "Atlas" : "Atlas"}</span></button>
          </div>
          <div className="explore-heading">
            <div className="cosmic-eyebrow"><span/> {error ? t.unavailable : loading ? t.connecting : t.connected}</div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
          {flightGuideReady && (flightGuideOpen ? (
            <aside aria-label={language === "pt" ? "Guia de voo" : "Flight guide"} style={{position:"absolute",zIndex:12,left:"clamp(18px,4vw,64px)",bottom:76,width:"min(330px,calc(100vw - 36px))",padding:"15px 16px",border:"1px solid rgba(126,205,238,.28)",borderRadius:15,color:"#e5f4ff",background:"linear-gradient(145deg,rgba(10,25,46,.94),rgba(5,12,27,.94))",boxShadow:"0 18px 55px rgba(0,0,0,.4),inset 0 1px rgba(255,255,255,.05)",backdropFilter:"blur(20px)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:11}}>
                <span style={{display:"flex",alignItems:"center",gap:8,color:"#8bdcf4",fontSize:8,fontWeight:800,letterSpacing:".16em"}}><Orbit size={14}/>{language === "pt" ? "GUIA DE VOO · ODYSSEY" : "FLIGHT GUIDE · ODYSSEY"}</span>
                <button type="button" aria-label={language === "pt" ? "Fechar guia" : "Close guide"} onClick={() => {setFlightGuideOpen(false);try{window.localStorage.setItem("exo-flight-guide-v1","closed");}catch{}}} style={{display:"grid",placeItems:"center",width:27,height:27,border:"1px solid rgba(143,180,218,.18)",borderRadius:8,color:"#9db6d0",background:"rgba(255,255,255,.04)"}}><X size={14}/></button>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:11}}>
                {[0,1,2].map((step) => <span key={step} style={{height:3,flex:1,borderRadius:8,background:flightGuideStep>step?"#7ce6d0":"rgba(139,174,207,.2)",boxShadow:flightGuideStep>step?"0 0 9px rgba(124,230,208,.45)":"none"}}/>)}
              </div>
              <div style={{color:"#7899bb",fontSize:7,fontWeight:800,letterSpacing:".15em",marginBottom:6}}>{language === "pt" ? (flightGuideStep===3?"ROTA CONCLUÍDA":`PASSO ${flightGuideStep+1} DE 3`) : (flightGuideStep===3?"ROUTE COMPLETE":`STEP ${flightGuideStep+1} OF 3`)}</div>
              <strong style={{display:"block",fontSize:15,fontWeight:600,letterSpacing:".01em",marginBottom:5}}>{flightGuideStep===0?(language==="pt"?"Encontra o teu primeiro mundo":"Find your first world"):flightGuideStep===1?(language==="pt"?"Analisa o planeta":"Scan the planet"):flightGuideStep===2?(language==="pt"?"Descobre a ciência":"Unlock the science"):(language==="pt"?"Estás pronto para explorar!":"You're ready to explore!")}</strong>
              <p style={{margin:"0 0 13px",color:"#9bb0c9",fontSize:10,lineHeight:1.55}}>{flightGuideStep===0?(language==="pt"?"Seleciona uma estrela ou planeta no mapa 3D. A ODYSSEY leva-te até ao sistema.":"Select a star or planet in the 3D map. ODYSSEY will take you into its system."):flightGuideStep===1?(language==="pt"?"Abre o painel do mundo e inicia uma análise aos parâmetros que o catálogo científico realmente contém.":"Open the world panel and scan the parameters that the scientific catalogue actually contains."):flightGuideStep===2?(language==="pt"?"Abre o perfil científico para explorar medições publicadas, métodos de deteção e evidência.":"Open the scientific profile to explore published measurements, detection methods and evidence."):(language==="pt"?"Primeira sequência concluída. Continua a viajar, descobrir sistemas e construir o teu Codex.":"First-contact sequence complete. Keep travelling, discovering systems and building your Codex.")}</p>
              {flightGuideStep===1 ? <button type="button" onClick={()=>setActiveOverlay("world")} style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",minHeight:36,padding:"0 11px",border:"1px solid rgba(117,216,239,.32)",borderRadius:8,color:"#d9f7ff",background:"rgba(65,128,185,.18)",fontSize:8,fontWeight:800,letterSpacing:".1em"}}>{language==="pt"?"MOSTRAR ANALISADOR":"SHOW SCANNER"}<ScanLine size={14}/></button> : flightGuideStep===2 ? <button type="button" onClick={()=>{setScienceVisited(true);setView("science");}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",minHeight:36,padding:"0 11px",border:"1px solid rgba(117,216,239,.32)",borderRadius:8,color:"#d9f7ff",background:"rgba(65,128,185,.18)",fontSize:8,fontWeight:800,letterSpacing:".1em"}}>{language==="pt"?"ABRIR PERFIL CIENTÍFICO":"OPEN SCIENTIFIC PROFILE"}<ChevronRight size={14}/></button> : flightGuideStep===0 ? <div style={{color:"#8cb2d1",fontSize:8,fontWeight:700,letterSpacing:".08em"}}>{language==="pt"?"USA O RATO OU TOCA NO ECRÃ PARA ESCOLHER":"CLICK OR TAP THE MAP TO SELECT"}</div> : <button type="button" onClick={()=>{setFlightGuideOpen(false);try{window.localStorage.setItem("exo-flight-guide-v1","closed");}catch{}}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",minHeight:36,padding:"0 11px",border:"1px solid rgba(124,230,197,.3)",borderRadius:8,color:"#baf5df",background:"rgba(40,143,119,.14)",fontSize:8,fontWeight:800,letterSpacing:".1em"}}>{language==="pt"?"CONTINUAR A EXPLORAR":"CONTINUE EXPLORING"}<Sparkles size={14}/></button>}
            </aside>
          ) : (
            <button type="button" onClick={()=>{setFlightGuideOpen(true);try{window.localStorage.removeItem("exo-flight-guide-v1");}catch{}}} style={{position:"absolute",zIndex:12,left:"clamp(18px,4vw,64px)",bottom:76,display:"flex",alignItems:"center",gap:8,minHeight:35,padding:"0 12px",border:"1px solid rgba(126,205,238,.25)",borderRadius:9,color:"#b9d8f1",background:"rgba(7,13,27,.78)",boxShadow:"0 8px 28px rgba(0,0,0,.2)",backdropFilter:"blur(14px)",fontSize:8,fontWeight:800,letterSpacing:".12em"}}><Orbit size={14}/>{language==="pt"?"GUIA DE VOO":"FLIGHT GUIDE"}<ChevronRight size={13}/></button>
          ))}
          <aside className={activeOverlay === "expedition" ? "expedition-hud is-expanded" : "expedition-hud"} aria-label={language === "pt" ? "Progresso da expedição" : "Expedition progress"}>
            <button type="button" className="expedition-hud-toggle" onClick={() => setActiveOverlay((current) => current === "expedition" ? "none" : "expedition")} aria-expanded={activeOverlay === "expedition"}>
              <span className="expedition-emblem"><Orbit size={17}/></span>
              <span className="expedition-hud-identity"><small>{language === "pt" ? "A TUA EXPEDIÇÃO" : "YOUR EXPEDITION"}</small><strong>{expeditionRank}</strong></span>
              <span className="expedition-level">{language === "pt" ? "NÍVEL" : "LVL"} {expeditionLevel}</span>
              <ChevronDown className="expedition-toggle-icon" size={15}/>
            </button>
            <div className="expedition-hud-details">
            <div className="expedition-xp-line"><span>{language === "pt" ? "EXPERIÊNCIA" : "EXPERIENCE"}</span><strong>{expeditionXp.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} XP</strong></div>
            <div className="expedition-xp-track"><span style={{width: levelProgress + "%"}}/></div>
            <div className="expedition-stats">
              <div><strong>{visitedHosts.length}</strong><small>{language === "pt" ? "SISTEMAS VISITADOS" : "SYSTEMS VISITED"}</small></div>
              <div><strong>{visitedHosts.length < 1 ? 1 - visitedHosts.length : visitedHosts.length < 5 ? 5 - visitedHosts.length : visitedHosts.length < 10 ? 10 - visitedHosts.length : 0}</strong><small>{language === "pt" ? "ATÉ À PRÓXIMA INSÍGNIA" : "TO NEXT BADGE"}</small></div>
            </div>
            <div className="expedition-badges" aria-label={language === "pt" ? "Insígnias desbloqueadas" : "Unlocked badges"}>
              {[1,5,10].map((milestone) => <span key={milestone} className={visitedHosts.length >= milestone ? "is-unlocked" : ""} title={language === "pt" ? milestone + " sistemas visitados" : milestone + " systems visited"}><Sparkles size={12}/>{milestone}</span>)}
            </div>
            <button type="button" className="expedition-mission-action" onClick={() => { setView("missions"); setActiveOverlay("none"); }}>
              <span>{language === "pt" ? "VER PRÓXIMAS MISSÕES" : "VIEW NEXT MISSIONS"}</span><ChevronRight size={13}/>
            </button>
            </div>
          </aside>
          {activeOverlay === "search" && <div className="galaxy-search-wrap">
            <Search size={17}/>
            <input id="galaxy-search" value={query} onFocus={() => setSearchOpen(true)} onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }} placeholder={t.search}/>
            <kbd>⌘ K</kbd>
            {searchOpen && query.trim() && <div className="galaxy-search-results">
              <div className="search-results-heading">{t.searchResults}<button onClick={() => {setQuery("");setSearchOpen(false);}}><X size={14}/></button></div>
              {results.length ? results.map((planet) => <button key={planet.pl_name} onClick={() => selectPlanet(planet)}><span className="search-world-icon"><Orbit size={15}/></span><span><strong>{planet.pl_name}</strong><small>{planet.hostname ?? "Unknown host"} · {planet.discoverymethod ?? "Discovery method not listed"}</small></span><ChevronRight size={15}/></button>) : <p>{t.noResults}</p>}
            </div>}
          </div>}
          <div className="explore-hint"><Orbit size={14}/>{t.drag}</div>
          <aside className={activeOverlay === "world" ? "world-inspector is-expanded" : "world-inspector is-collapsed"}>
            <button
              className="inspector-top"
              type="button"
              aria-expanded={activeOverlay === "world"}
              aria-label={activeOverlay === "world" ? (language === "pt" ? "Fechar detalhes do mundo" : "Close world details") : (language === "pt" ? "Abrir detalhes do mundo" : "Open world details")}
              onClick={() => setActiveOverlay((current) => current === "world" ? "none" : "world")}
            >
              <span>{t.selected}</span><span className="inspector-index">EXO / 001</span><ChevronDown className="inspector-toggle-icon" size={16}/>
            </button>
            <h2>{selected?.pl_name ?? (language === "pt" ? "Escolhe um mundo" : "Select a world")}</h2>
            <div className="inspector-details">
              <p className="inspector-host">{selected?.hostname ?? t.missionText}</p>
              <div className="inspector-stats">
                <div><small>{t.distance}</small><strong>{metric(selected?.sy_dist, language)} <i>{t.pc}</i></strong></div>
                <div><small>{t.radius}</small><strong>{metric(selected?.pl_rade, language)} <i>R⊕</i></strong></div>
                <div><small>{t.period}</small><strong>{metric(selected?.pl_orbper, language)} <i>{t.days}</i></strong></div>
              </div>
              <div className="inspector-source"><span/> {t.confirmed}</div>
              <button className={scanningPlanet === selected?.pl_name ? "inspector-scan-action is-scanning" : selected && scannedPlanets.includes(selected.pl_name) ? "inspector-scan-action is-scanned" : "inspector-scan-action"} disabled={!selected || scanningPlanet !== null} onClick={() => { if (!selected || scanningPlanet) return; if (scanTimer.current !== null) window.clearTimeout(scanTimer.current); setScanningPlanet(selected.pl_name); scanTimer.current = window.setTimeout(() => { setScannedPlanets((current) => current.includes(selected.pl_name) ? current : [...current, selected.pl_name]); setScanningPlanet(null); scanTimer.current = null; }, 1650); }}>
                <ScanLine size={15}/><span>{scanningPlanet === selected?.pl_name ? (language === "pt" ? "A ANALISAR..." : "SCANNING...") : selected && scannedPlanets.includes(selected.pl_name) ? (language === "pt" ? "ANÁLISE CONCLUÍDA" : "SCAN COMPLETE") : (language === "pt" ? "ANALISAR MUNDO" : "SCAN WORLD")}</span><strong>{selected ? [selected.pl_rade,selected.pl_bmasse,selected.pl_orbper,selected.pl_orbsmax,selected.pl_eqt,selected.discoverymethod].filter((value) => value !== null && value !== undefined).length + (language === "pt" ? " parâmetros" : " data points") : "—"}</strong>
              </button>
              {selected && scannedPlanets.includes(selected.pl_name) && <div className="scan-data-reveal" aria-live="polite">
                <div className="scan-data-heading"><span>{language === "pt" ? "DADOS ARQUIVADOS" : "DATA ARCHIVED"}</span><small>{language === "pt" ? "CATÁLOGO CIENTÍFICO" : "SCIENTIFIC CATALOGUE"}</small></div>
                <div className="scan-data-grid">
                  {[
                    {label:"RADIUS",value:selected.pl_rade,unit:"R⊕"},
                    {label:"MASS",value:selected.pl_bmasse,unit:"M⊕"},
                    {label:"ORBIT",value:selected.pl_orbper,unit:language === "pt" ? "dias" : "days"},
                    {label:"DISTANCE",value:selected.pl_orbsmax,unit:"AU"},
                    {label:"TEMP.",value:selected.pl_eqt,unit:"K"},
                    {label:"METHOD",value:selected.discoverymethod,unit:""},
                  ].filter((entry) => entry.value !== null && entry.value !== undefined).map((entry) => <div key={entry.label}><small>{entry.label}</small><strong>{typeof entry.value === "number" ? metric(entry.value,language) : entry.value}</strong>{entry.unit && <i>{entry.unit}</i>}</div>)}
                </div>
                <p>{language === "pt" ? "Valores publicados no catálogo. Campos ausentes não são estimados." : "Published catalogue values. Missing fields are not estimated."}</p>
              </div>}
              <button className="inspector-action" onClick={() => { setScienceVisited(true); setView("science"); }} disabled={!selected}>{t.inspect}<ChevronRight size={16}/></button>
            </div>
          </aside>
          {activeOverlay === "systems" && <div className="system-dock">
            <div className="dock-heading"><span>{selected?.hostname ?? (language === "pt" ? "SISTEMA SELECIONADO" : "SELECTED SYSTEM")}</span><small>{systemPlanets.length} {language === "pt" ? "mundos" : "worlds"}</small></div>
            <div className="dock-worlds">{systemPlanets.map((planet) => <button key={planet.pl_name} className={selected?.pl_name === planet.pl_name ? "dock-world is-selected" : "dock-world"} onClick={() => selectPlanet(planet)}><span/><strong>{planet.pl_name}</strong></button>)}</div>
          </div>}
          <div className="explore-bottom-note">{loading ? t.loading : error ? error : loadingMore ? t.loadingMore : t.note}</div>
        </section>
      ) : (
        <section className="galaxy-workspace">
          <div className="workspace-header">
            <div className="workspace-breadcrumb"><button onClick={() => setView("explore")}>{t.explore}</button><ChevronRight size={14}/><span>{nav.find((n) => n.id === view)?.label}</span></div>
            <h1>{nav.find((n) => n.id === view)?.label}</h1>
            <p>{view === "systems" ? t.allSystems : view === "science" ? t.scienceIntro : view === "tools" ? t.toolsIntro : view === "data" ? t.dataIntro : view === "missions" ? (language === "pt" ? "Completa objetivos científicos reais enquanto exploras o arquivo de exoplanetas." : "Complete real science objectives as you explore the exoplanet archive.") : view === "codex" ? (language === "pt" ? "A tua coleção pessoal de mundos descobertos. Cada registo mantém os dados científicos do catálogo." : "Your personal collection of discovered worlds. Every entry retains its catalogue science.") : t.academyIntro}</p>
          </div>
          {view === "systems" && <div className="workspace-content"><StellarSystemDirectory planets={planets} language={language} onSelect={selectPlanet}/></div>}
          {view === "science" && <div className="workspace-content science-workspace">
            <div className="selected-world-banner"><div><small>{t.selected}</small><h2>{selected?.pl_name ?? "—"}</h2><p>{selected?.hostname ?? "—"}</p></div><button onClick={() => setView("explore")}>{t.back}<ChevronRight size={15}/></button></div>
            <ScientificWorkbench language={language}/>
            {selected && <SystemAtlas planet={selected} language={language} onSelect={selectPlanet}/>}
          </div>}
          {view === "tools" && <div className="workspace-content tools-workspace">
            <DiscoveryLab language={language}/>
            <PlanetComparison planets={planets} language={language} initialPlanet={selected?.pl_name}/>
            <InterstellarLab planet={selected} language={language}/>
          </div>}
          {view === "data" && <div className="workspace-content data-workspace">
            <div className="data-source-strip"><div><Database size={18}/><span><strong>{t.nasa}</strong><small>6,429 confirmed records · local snapshot</small></span></div><div><Globe size={18}/><span><strong>{t.eu}</strong><small>Independent catalogue · original values retained</small></span></div></div>
            <div className="data-provenance-note"><strong>{t.provenance}</strong><p>{t.dataIntro}</p></div>
            <ExoplanetEuExplorer language={language}/>
            <CatalogueCrosscheck language={language}/>
          </div>}
          {view === "missions" && <div className="workspace-content mission-board">
            <div className="mission-board-summary">
              <div><small>{language === "pt" ? "CAMPANHA DE EXPLORAÇÃO" : "EXPLORATION CAMPAIGN"}</small><strong>{completedMissions}/5</strong><span>{language === "pt" ? "objetivos concluídos" : "objectives completed"}</span></div>
              <div className="mission-board-progress"><span style={{width: (completedMissions / 5 * 100) + "%"}}/></div>
            </div>
            {[
              {done:missionChecks[0],number:"01",title:language === "pt" ? "Primeiro contacto" : "First contact",desc:language === "pt" ? "Entra num sistema estelar confirmado e inicia a tua expedição." : "Enter a confirmed star system and begin your expedition.",reward:120},
              {done:missionChecks[1],number:"02",title:language === "pt" ? "Olhar científico" : "Scientific perspective",desc:language === "pt" ? "Abre o perfil científico de um mundo e consulta as medições publicadas." : "Open a world's scientific profile and inspect its published measurements.",reward:80},
              {done:missionChecks[2],number:"03",title:language === "pt" ? "Uma família de mundos" : "A family of worlds",desc:language === "pt" ? "Explora um sistema com mais do que um planeta confirmado." : "Explore a system with more than one confirmed planet.",reward:80},
              {done:missionChecks[3],number:"04",title:language === "pt" ? "Detetive planetário" : "Planet detective",desc:language === "pt" ? "Seleciona um planeta com método de deteção registado no catálogo." : "Select a planet with a detection method recorded in the catalogue.",reward:80},
              {done:missionChecks[4],number:"05",title:language === "pt" ? "Primeira análise" : "First scan",desc:language === "pt" ? "Executa uma análise e arquiva os parâmetros científicos disponíveis de um mundo." : "Run a scan and archive the available scientific parameters for a world.",reward:35},
            ].map((mission) => <article key={mission.number} className={mission.done ? "mission-card is-complete" : "mission-card"}>
              <span className="mission-number">{mission.done ? "✓" : mission.number}</span>
              <div className="mission-card-copy"><small>{mission.done ? (language === "pt" ? "CONCLUÍDA" : "COMPLETED") : (language === "pt" ? "OBJETIVO" : "OBJECTIVE")}</small><h2>{mission.title}</h2><p>{mission.desc}</p></div>
              <strong className="mission-reward">+{mission.reward} XP</strong>
            </article>)}
            <button className="mission-return" onClick={() => setView("explore")}><Orbit size={16}/>{language === "pt" ? "CONTINUAR A EXPLORAÇÃO" : "CONTINUE EXPLORING"}<ChevronRight size={16}/></button>
          </div>}
          {view === "codex" && <div className="workspace-content codex-workspace">
            <div className="codex-overview">
              <div><small>{language === "pt" ? "ARQUIVO PESSOAL" : "PERSONAL ARCHIVE"}</small><strong>{discoveredPlanets.length}</strong><span>{language === "pt" ? "mundos descobertos" : "worlds discovered"}</span></div>
              <div><small>{language === "pt" ? "SISTEMAS EXPLORADOS" : "SYSTEMS EXPLORED"}</small><strong>{visitedHosts.length}</strong><span>{language === "pt" ? "estrelas hospedeiras" : "host stars"}</span></div>
              <div><small>{language === "pt" ? "MÉTODOS REGISTADOS" : "RECORDED METHODS"}</small><strong>{new Set(planets.filter((p) => discoveredPlanets.includes(p.pl_name) && p.discoverymethod).map((p) => p.discoverymethod)).size}</strong><span>{language === "pt" ? "métodos de deteção" : "detection methods"}</span></div>
            </div>
            <div className="codex-toolbar">
              <div><h2>{language === "pt" ? "Coleção de mundos" : "World collection"}</h2><p>{language === "pt" ? "A cobertura dos dados indica quantas propriedades científicas estão disponíveis — não é uma classificação de raridade." : "Data coverage shows how many scientific properties are available — it is not a rarity ranking."}</p></div>
              <div className="codex-filters">
                <button className={codexFilter === "discovered" ? "is-active" : ""} onClick={() => { setCodexFilter("discovered"); setCodexLimit(24); }}>{language === "pt" ? "Descobertos" : "Discovered"}</button>
                <button className={codexFilter === "all" ? "is-active" : ""} onClick={() => { setCodexFilter("all"); setCodexLimit(24); }}>{language === "pt" ? "Todo o catálogo" : "Full catalogue"}</button>
              </div>
            </div>
            {codexEntries.length ? <><div className="codex-grid">{visibleCodexEntries.map((planet) => {
              const fields = [planet.pl_rade, planet.pl_bmasse, planet.pl_orbper, planet.pl_eqt, planet.sy_dist].filter((value) => typeof value === "number" && Number.isFinite(value)).length;
              const coverage = fields >= 4 ? (language === "pt" ? "DADOS AMPLOS" : "RICH DATA") : fields >= 2 ? (language === "pt" ? "DADOS PARCIAIS" : "PARTIAL DATA") : (language === "pt" ? "REGISTO BÁSICO" : "CORE RECORD");
              const saved = discoveredPlanets.includes(planet.pl_name);
              return <article className="codex-world-card" key={planet.pl_name}>
                <div className="codex-world-art"><span className="codex-orbit codex-orbit-one"/><span className="codex-orbit codex-orbit-two"/><span className="codex-planet-globe"/><small>{saved ? (language === "pt" ? "NO TEU CODEX" : "IN YOUR CODEX") : (language === "pt" ? "CATÁLOGO" : "CATALOGUE")}</small></div>
                <div className="codex-world-info"><div className="codex-world-topline"><span>{coverage}</span><span>{fields}/5</span></div><h3>{planet.pl_name}</h3><p>{planet.hostname ?? (language === "pt" ? "Estrela desconhecida" : "Unknown host")}</p>
                  <div className="codex-metrics"><span><small>RADIUS</small><strong>{metric(planet.pl_rade, language)} R⊕</strong></span><span><small>ORBIT</small><strong>{metric(planet.pl_orbper, language)} d</strong></span></div>
                  <button onClick={() => selectPlanet(planet)}>{language === "pt" ? "EXPLORAR MUNDO" : "EXPLORE WORLD"}<ChevronRight size={14}/></button>
                </div>
              </article>;
            })}</div>{codexEntries.length > visibleCodexEntries.length && <button className="codex-load-more" onClick={() => setCodexLimit((current) => current + 24)}>{language === "pt" ? "CARREGAR MAIS" : "LOAD MORE"} · {visibleCodexEntries.length}/{codexEntries.length}</button>}</> : <div className="codex-empty"><Sparkles size={26}/><h3>{language === "pt" ? "A tua coleção começa aqui" : "Your collection starts here"}</h3><p>{language === "pt" ? "Explora a galáxia e seleciona um planeta para o guardar automaticamente no teu Codex." : "Explore the galaxy and select a planet to automatically add it to your Codex."}</p><button onClick={() => setView("explore")}>{language === "pt" ? "COMEÇAR A EXPLORAR" : "START EXPLORING"}<ChevronRight size={14}/></button></div>}
          </div>}
          {view === "academy" && <div className="workspace-content academy-workspace"><MissionControl planets={planets} selected={selected} language={language} onSelect={selectPlanet} xp={expeditionXp} visitedHosts={visitedHosts} multiSystemVisited={multiSystemVisited} methodDiscovered={methodDiscovered}/><ScienceAcademy language={language}/></div>}
        </section>
      )}
    </main>
  );
}
