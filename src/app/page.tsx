"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowDownRight, BookOpen, Languages, Orbit, Sparkles } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";
import ScienceAcademy from "@/components/science-academy";
import StellarSystemDirectory from "@/components/stellar-system-directory";
import MissionControl from "@/components/mission-control";

const UniverseScene = dynamic(() => import("@/components/universe-scene"), { ssr: false });
type Language = "en" | "pt";

const copy = {
  en: {
    navDiscoveries: "Missions", navSolar: "Systems", navAcademy: "Academy", navSources: "Archives", archive: "Archive connected",
    eyebrow: "A living map of distant worlds", titleA: "Worlds", titleB: "unseen.",
    hero: "Travel beyond our solar system. Explore confirmed exoplanets and the stars they call home — powered by real astronomical data.",
    drag: "Drag to rotate · Pinch or scroll to zoom", selected: "Selected world / NASA archive",
    exploreCatalog: "Explore the catalogue", selectWorld: "Select a world from the catalog to inspect its published parameters.",
    orbiting: "Orbiting", unlisted: "an unlisted host star", artwork: "Measurements are published values; the 3D artwork is illustrative.",
    hostStar: "Host star", distance: "Distance", radius: "Radius", orbitalPeriod: "Orbital period", days: "days",
    confirmed: "Confirmed planet · NASA PSCompPars", explore: "Explore discoveries",
    worldsLoaded: "Worlds loaded", connectedSource: "Connected data source", roadmap: "Sources in roadmap", archiveLabel: "Scientific archive",
    guideEyebrow: "Start exploring", guideTitle: "The universe, made easier to explore",
    guideIntro: "You do not need to be an astronomer to begin. Follow these simple steps, then open the scientific details whenever you want to go deeper.",
    step1Title: "1. Choose a world", step1: "Browse the catalog or search for a planet, its host star, or the method used to discover it.",
    step2Title: "2. Explore its system", step2: "Select a planet to see its host star and the measurements available in the scientific archive.",
    step3Title: "3. Move in 3D", step3: "Drag to rotate the scene. Pinch on a touchscreen or scroll with a mouse to zoom in and out.",
    step4Title: "4. Read the evidence", step4: "Check the source, units, and notes. A missing value is shown as unavailable, never guessed.",
    scienceNoteTitle: "A note about scientific accuracy",
    scienceNote: "Planet artwork is illustrative and is not a photograph or a reconstruction of the planet's real surface. The 3D size and appearance do not represent measured scale. Measurements come from the cited archive and may be based on different publications.",
    glossaryTitle: "A few useful terms",
    termExoplanet: "Exoplanet", defExoplanet: "A planet that orbits a star other than our Sun.",
    termHost: "Host star", defHost: "The star around which a planet orbits.",
    termLightYear: "Parsec (pc)", defLightYear: "A distance unit used in astronomy. One parsec is about 3.26 light-years.",
    termOrbital: "Orbital period", defOrbital: "The time a planet takes to complete one orbit around its star.",
    termRadius: "Planet radius", defRadius: "The planet's radius compared with Earth's when shown in Earth radii (R⊕).",
    catalogEyebrow: "The scientific catalog", catalogTitle: "Discover distant worlds",
    catalogIntro: "Search confirmed exoplanets, inspect their host stars and explore published measurements. Composite values can come from different publications, so they are not always one internally consistent solution.",
    searchPlaceholder: "Search planets, stars, methods…", searchLabel: "Search the exoplanet catalog",
    updating: "Updating catalog…", shown: "worlds shown", method: "Discovery method", allMethods: "All methods",
    confirmedTag: "Confirmed", hostUnknown: "Host star unknown", discovered: "discovered",
    noMethod: "Discovery method not listed", noWorlds: "No worlds found", trySearch: "Try another planet name, host star or discovery method.",
    loadingMore: "Loading more worlds…", loadMore: "Load more discoveries",
    sourceName: "NASA EXOPLANET ARCHIVE · PSCOMPPARS · CONFIRMED ONLY",
    buildEyebrow: "Built to grow", sourceTitle: "One universe. Many sources.",
    sourceIntro: "The catalog is designed around independent data providers. New missions and scientific archives can be connected without rebuilding the experience.",
    connected: "Connected", planned: "Planned", exploreSource: "Explore source",
    footer: "EXOPLANETS — A journey beyond the familiar", footerTag: "Science-led exploration",
    language: "Language", english: "English", portuguese: "Português",
    sciencePanelTitle: "Understanding this world", sciencePanelIntro: "These are published archive parameters for the selected planet and its host system. Each value keeps its original scientific unit.",
    mass: "Planet mass", density: "Bulk density", transitDepth: "Transit depth", transitDuration: "Transit duration", radialVelocity: "Radial-velocity amplitude", equilibriumTemp: "Equilibrium temperature", stellarTemp: "Host star temperature",
    stellarType: "Stellar classification", orbitSize: "Orbital distance", incidentFlux: "Stellar energy received",
    discoveryFacility: "Discovery facility", systemPlanets: "Planets in system", systemStars: "Stars in system",
    massHelp: "Mass compared with Earth. The archive also identifies whether the value is a measured mass or a minimum mass estimate.",
    transitDepthHelp: "Percentage decrease in the star’s brightness when the planet passes in front of it.",
    transitDurationHelp: "Published time taken by the planet to cross the visible disc of its star.",
    radialVelocityHelp: "Half the peak-to-peak change in the host star’s radial velocity caused by the planet’s gravitational pull.",
    massProvenance: "Mass estimate basis", transitFlag: "Transit observed", radialVelocityFlag: "Radial-velocity signal", yes: "Yes", no: "No",
    densityHelp: "Average mass per unit volume. It can help constrain a planet's possible composition.",
    equilibriumHelp: "Model-based temperature estimate from absorbed and emitted energy. It is not a direct measurement of surface temperature.",
    stellarTempHelp: "Effective temperature of the host star, in kelvin.",
    orbitHelp: "Semi-major axis: the average size of the orbit, expressed in astronomical units.",
    fluxHelp: "Stellar energy received per area, relative to the value received by Earth.",
    discoveryStoryKicker: "The story of discovery", discoveryStoryTitle: "How we find new worlds",
    discoveryStoryIntro: "Explore the pace of confirmed exoplanet discoveries and the techniques astronomers use to detect them.",
    unavailable: "Not reported in this archive record",
    researchTitle: "Research & publications", researchIntro: "Published parameter sets and discovery references recorded by the NASA archive.",
    discoveryPaper: "Discovery publication", parameterStudies: "Planet parameter studies", preferredSet: "Archive default", publicationDate: "Publication date",
    facility: "Facility", telescope: "Telescope", instrument: "Instrument", openAds: "Find publication", noReferences: "No publication references are listed for this planet in this archive record.",
    loadingReferences: "Loading publications…", referencesError: "Publication references could not be loaded.",
    radiusBand: "Radius range", allSizes: "All sizes", compact: "≤ 1.25 R⊕", intermediate: "1.25–2 R⊕", larger: "> 2 R⊕",
    sortBy: "Sort by", newest: "Newest discoveries", radiusAsc: "Smallest radius", radiusDesc: "Largest radius", periodAsc: "Shortest orbit",
    loadedNote: "Filters apply to the planets currently loaded from the NASA archive. Radius ranges are browsing groups, not official planet classes."
  },
  pt: {
    navDiscoveries: "Missões", navSolar: "Sistemas", navAcademy: "Academia", navSources: "Arquivos", archive: "Arquivo ligado",
    eyebrow: "Um mapa vivo de mundos distantes", titleA: "Mundos", titleB: "por descobrir.",
    hero: "Viaja para além do nosso Sistema Solar. Explora exoplanetas confirmados e as estrelas que orbitam, com dados astronómicos reais.",
    drag: "Arrasta para rodar · Aperta ou desliza para ampliar", selected: "Mundo selecionado / Arquivo NASA",
    exploreCatalog: "Explorar catálogo", selectWorld: "Seleciona um mundo no catálogo para consultar os parâmetros publicados.",
    orbiting: "Orbita", unlisted: "uma estrela hospedeira não identificada", artwork: "As medições são valores publicados; a imagem 3D é ilustrativa.",
    hostStar: "Estrela hospedeira", distance: "Distância", radius: "Raio", orbitalPeriod: "Período orbital", days: "dias",
    confirmed: "Planeta confirmado · NASA PSCompPars", explore: "Explorar descobertas",
    worldsLoaded: "Mundos carregados", connectedSource: "Fonte de dados ligada", roadmap: "Fontes planeadas", archiveLabel: "Arquivo científico",
    guideEyebrow: "Começa a explorar", guideTitle: "O Universo, mais fácil de explorar",
    guideIntro: "Não precisas de ser astrónomo para começar. Segue estes passos simples e consulta os detalhes científicos sempre que quiseres aprofundar.",
    step1Title: "1. Escolhe um mundo", step1: "Percorre o catálogo ou pesquisa um planeta, a sua estrela hospedeira ou o método usado para o descobrir.",
    step2Title: "2. Explora o sistema", step2: "Seleciona um planeta para veres a estrela que orbita e as medições disponíveis no arquivo científico.",
    step3Title: "3. Navega em 3D", step3: "Arrasta para rodar a cena. No ecrã tátil, usa dois dedos para ampliar; com o rato, usa a roda.",
    step4Title: "4. Consulta a evidência", step4: "Verifica a fonte, as unidades e as notas. Um valor em falta é indicado como indisponível, nunca é inventado.",
    scienceNoteTitle: "Uma nota sobre rigor científico",
    scienceNote: "As imagens dos planetas são ilustrativas: não são fotografias nem reconstruções da superfície real. O tamanho e o aspeto em 3D não representam uma escala medida. As medições vêm do arquivo indicado e podem ter origem em publicações diferentes.",
    glossaryTitle: "Alguns conceitos úteis",
    termExoplanet: "Exoplaneta", defExoplanet: "Planeta que orbita uma estrela diferente do nosso Sol.",
    termHost: "Estrela hospedeira", defHost: "Estrela em torno da qual um planeta descreve a sua órbita.",
    termLightYear: "Parsec (pc)", defLightYear: "Unidade de distância usada em Astronomia. Um parsec corresponde a cerca de 3,26 anos-luz.",
    termOrbital: "Período orbital", defOrbital: "Tempo que um planeta demora a completar uma órbita em torno da sua estrela.",
    termRadius: "Raio do planeta", defRadius: "Raio do planeta comparado com o da Terra, quando indicado em raios terrestres (R⊕).",
    catalogEyebrow: "Catálogo científico", catalogTitle: "Descobre mundos distantes",
    catalogIntro: "Pesquisa exoplanetas confirmados, consulta as estrelas hospedeiras e explora medições publicadas. Alguns parâmetros combinam publicações diferentes e podem não corresponder a uma única solução totalmente consistente.",
    searchPlaceholder: "Pesquisar planetas, estrelas, métodos…", searchLabel: "Pesquisar no catálogo de exoplanetas",
    updating: "A atualizar catálogo…", shown: "mundos apresentados", method: "Método de descoberta", allMethods: "Todos os métodos",
    confirmedTag: "Confirmado", hostUnknown: "Estrela hospedeira desconhecida", discovered: "descoberto em",
    noMethod: "Método de descoberta não indicado", noWorlds: "Não foram encontrados mundos", trySearch: "Experimenta outro nome de planeta, estrela hospedeira ou método de descoberta.",
    loadingMore: "A carregar mais mundos…", loadMore: "Carregar mais descobertas",
    sourceName: "NASA EXOPLANET ARCHIVE · PSCOMPPARS · APENAS CONFIRMADOS",
    buildEyebrow: "Preparado para crescer", sourceTitle: "Um Universo. Muitas fontes.",
    sourceIntro: "O catálogo foi concebido para integrar fontes de dados independentes. Novas missões e arquivos científicos poderão ser ligados sem reconstruir a experiência.",
    connected: "Ligada", planned: "Planeada", exploreSource: "Consultar fonte",
    footer: "EXOPLANETS — Uma viagem para além do conhecido", footerTag: "Exploração orientada pela ciência",
    language: "Idioma", english: "English", portuguese: "Português",
    sciencePanelTitle: "Compreender este mundo", sciencePanelIntro: "Estes são parâmetros publicados no arquivo para o planeta selecionado e o respetivo sistema. Cada valor mantém a sua unidade científica original.",
    mass: "Massa do planeta", density: "Densidade média", transitDepth: "Profundidade do trânsito", transitDuration: "Duração do trânsito", radialVelocity: "Amplitude da velocidade radial", equilibriumTemp: "Temperatura de equilíbrio", stellarTemp: "Temperatura da estrela",
    stellarType: "Classificação estelar", orbitSize: "Distância orbital", incidentFlux: "Energia recebida da estrela",
    discoveryFacility: "Observatório / instalação de descoberta", systemPlanets: "Planetas no sistema", systemStars: "Estrelas no sistema",
    massHelp: "Massa comparada com a da Terra. O arquivo também identifica se o valor é uma massa medida ou uma estimativa de massa mínima.",
    transitDepthHelp: "Percentagem de diminuição do brilho da estrela quando o planeta passa à sua frente.",
    transitDurationHelp: "Tempo publicado que o planeta demora a atravessar o disco visível da estrela.",
    radialVelocityHelp: "Metade da variação máxima da velocidade radial da estrela causada pela atração gravitacional do planeta.",
    massProvenance: "Base da estimativa de massa", transitFlag: "Trânsito observado", radialVelocityFlag: "Sinal de velocidade radial", yes: "Sim", no: "Não",
    densityHelp: "Massa média por unidade de volume. Ajuda a limitar as possíveis composições do planeta.",
    equilibriumHelp: "Estimativa baseada num modelo do equilíbrio entre energia absorvida e emitida. Não é uma medição direta da temperatura à superfície.",
    stellarTempHelp: "Temperatura efetiva da estrela hospedeira, em kelvin.",
    orbitHelp: "Semieixo maior: dimensão média da órbita, expressa em unidades astronómicas.",
    fluxHelp: "Energia recebida da estrela por unidade de área, relativamente à recebida pela Terra.",
    discoveryStoryKicker: "A história das descobertas", discoveryStoryTitle: "Como encontramos novos mundos",
    discoveryStoryIntro: "Explora o ritmo das descobertas de exoplanetas confirmados e as técnicas usadas pelos astrónomos para os detetar.",
    unavailable: "Não indicado neste registo do arquivo",
    researchTitle: "Investigação e publicações", researchIntro: "Conjuntos de parâmetros publicados e referências de descoberta registados no arquivo NASA.",
    discoveryPaper: "Publicação da descoberta", parameterStudies: "Estudos dos parâmetros do planeta", preferredSet: "Conjunto preferencial do arquivo", publicationDate: "Data de publicação",
    facility: "Instalação", telescope: "Telescópio", instrument: "Instrumento", openAds: "Consultar publicação", noReferences: "Não existem referências bibliográficas indicadas para este planeta neste registo do arquivo.",
    loadingReferences: "A carregar publicações…", referencesError: "Não foi possível carregar as referências bibliográficas.",
    radiusBand: "Intervalo de raio", allSizes: "Todos os tamanhos", compact: "≤ 1,25 R⊕", intermediate: "1,25–2 R⊕", larger: "> 2 R⊕",
    sortBy: "Ordenar por", newest: "Descobertas recentes", radiusAsc: "Menor raio", radiusDesc: "Maior raio", periodAsc: "Órbita mais curta",
    loadedNote: "Os filtros aplicam-se aos planetas atualmente carregados do arquivo NASA. Os intervalos de raio são grupos de navegação, não classes oficiais de planetas."
  }
} as const;

function value(input: number | undefined, digits = 1) {
  return typeof input === "number" && Number.isFinite(input) ? input.toFixed(digits) : "—";
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [planets, setPlanets] = useState<Exoplanet[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalWorlds, setTotalWorlds] = useState(0);
  const [selected, setSelected] = useState<Exoplanet | null>(null);
  const [error, setError] = useState("");
  const t = copy[language];

  useEffect(() => {
    const saved = window.localStorage.getItem("exoplanets-language");
    if (saved === "pt" || saved === "en") setLanguage(saved);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("exoplanets-language", language);
    document.documentElement.lang = language === "pt" ? "pt-PT" : "en";
  }, [language]);

  useEffect(() => {
    const controller = new AbortController();
    const pageSize = 1000;

    async function loadCompleteCatalogue() {
      let pageNumber = 1;
      let hasMore = true;
      let allWorlds: Exoplanet[] = [];

      while (hasMore && !controller.signal.aborted) {
        const response = await fetch(`/api/exoplanets?page=${pageNumber}&pageSize=${pageSize}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load the internal exoplanet library.");

        const rows = Array.isArray(data.planets) ? data.planets as Exoplanet[] : [];
        if (pageNumber === 1 && rows.length === 0) {
          throw new Error("The internal astronomy library is empty. The catalogue sync must complete first.");
        }

        allWorlds = [...allWorlds, ...rows];
        setPlanets(allWorlds);
        if (pageNumber === 1) {
          setTotalWorlds(Number(data.total ?? rows.length));
          setSelected(rows.find((planet) => planet.pl_name === "TRAPPIST-1 e") ?? rows[0]);
          setLoading(false);
        }

        hasMore = Boolean(data.hasMore);
        pageNumber += 1;
        setLoadingMore(hasMore);
      }
    }

    loadCompleteCatalogue()
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load the internal exoplanet library.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Exoplanets home"><span className="brand-mark" /> EXOPLANETS</a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#missions">{language === "pt" ? "Missões" : "Missions"}</a>
          <a href="#stellar-systems">{language === "pt" ? "Sistemas" : "Systems"}</a>
          <a href="#academy">{t.navAcademy}</a>
        </nav>
        <div className="top-actions">
          <span className="archive-indicator"><i className="live-dot" /> {loading ? (language === "pt" ? "A ligar ao arquivo" : "Connecting to archive") : error ? (language === "pt" ? "Arquivo indisponível" : "Archive unavailable") : t.archive}</span>
          <div className="language-switch" role="group" aria-label={t.language}>
            <Languages size={14} aria-hidden="true" />
            <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"}>EN</button>
            <span aria-hidden="true">/</span>
            <button type="button" onClick={() => setLanguage("pt")} aria-pressed={language === "pt"}>PT</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">{t.eyebrow}</div>
          <h1>{t.titleA}<br /><span>{t.titleB}</span></h1>
          <p className="hero-sub">{t.hero}</p>
        </div>
        <div className="scene-wrap"><UniverseScene planet={selected ?? null} language={language} onSelect={async (planet) => { const match = planets.find((item) => item.pl_name === planet.pl_name); if (match) { setSelected(match); return; } try { const response = await fetch(`/api/exoplanets?q=${encodeURIComponent(planet.pl_name)}&page=1&pageSize=100`); if (!response.ok) { setSelected(planet); return; } const data = await response.json(); const full = (Array.isArray(data.planets) ? data.planets as Exoplanet[] : []).find((item) => item.pl_name === planet.pl_name); setSelected(full ?? planet); } catch { setSelected(planet); } }} /></div>
        <div className="scene-hint"><Orbit size={13} /> {t.drag}</div>
        <aside className="hero-panel">
          <div className="panel-kicker">{t.selected}</div>
          <div className="panel-title">{selected?.pl_name ?? t.exploreCatalog}</div>
          <div className="panel-desc">{selected
            ? <>{t.orbiting} {selected.hostname ?? t.unlisted}. {t.artwork}</>
            : t.selectWorld}</div>
          <div className="panel-rule" />
          <div className="stat-grid">
            <div><div className="stat-label">{t.hostStar}</div><div className="stat-value">{selected?.hostname ?? "—"}</div></div>
            <div><div className="stat-label">{t.distance}</div><div className="stat-value">{value(selected?.sy_dist)}<span className="stat-unit">pc</span></div></div>
            <div><div className="stat-label">{t.radius}</div><div className="stat-value">{value(selected?.pl_rade)}<span className="stat-unit">R⊕</span></div></div>
            <div><div className="stat-label">{t.orbitalPeriod}</div><div className="stat-value">{value(selected?.pl_orbper)}<span className="stat-unit">{t.days}</span></div></div>
          </div>
          <div className="panel-rule" />
          <div className="panel-footnote"><span className="verified-dot" /> {t.confirmed}</div>
          <button className="outline-button" onClick={() => document.getElementById("missions")?.scrollIntoView({ behavior: "smooth" })}>{t.explore} <ArrowDownRight size={14} /></button>
        </aside>
      </section>
      <div className="catalogue-status" role={error ? "alert" : "status"}>
        {loading ? (language === "pt" ? "A ligar à biblioteca astronómica…" : "Connecting to the astronomy library…")
          : error ? error
          : `${totalWorlds.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} ${language === "pt" ? "mundos confirmados disponíveis" : "confirmed worlds available"}${loadingMore ? (language === "pt" ? " · a carregar o mapa completo…" : " · loading the full map…") : ""}`}
      </div>


      <MissionControl planets={planets} selected={selected} language={language} onSelect={(planet) => {
        setSelected(planet);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }} />

      <section id="stellar-systems" className="systems-stage">
        <div className="systems-stage-heading">
          <div className="section-kicker"><Orbit size={14} /> {language === "pt" ? "Mapa de sistemas" : "Stellar map"}</div>
          <h2 className="section-title">{language === "pt" ? "Escolhe o teu próximo destino" : "Choose your next destination"}</h2>
          <p className="section-description">{language === "pt" ? "Explora sistemas reais, descobre quantos planetas conhecemos e entra diretamente na sua representação 3D." : "Explore real systems, see how many planets are known and jump straight into their 3D view."}</p>
        </div>
        <StellarSystemDirectory planets={planets} language={language} onSelect={(planet) => {
          setSelected(planet);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }} />
      </section>

      <div className="academy-stage">
        <ScienceAcademy language={language} />
      </div>

      <footer className="footer"><span>{t.footer}</span><span><Sparkles size={12} /> {t.footerTag}</span></footer>
    </main>
  );
}
