"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, BookOpen, ChevronDown, Database, GraduationCap, Languages, Orbit, Search, Sparkles } from "lucide-react";
import type { Exoplanet, CatalogSource, PlanetPublication } from "@/lib/catalog/types";
import DiscoveryInsights from "@/components/discovery-insights";
import PlanetComparison from "@/components/planet-comparison";
import DiscoveryLab from "@/components/discovery-lab";
import SystemAtlas from "@/components/system-atlas";
import InterstellarLab from "@/components/interstellar-lab";
import StellarSystemDirectory from "@/components/stellar-system-directory";
import PersonalObservatory from "@/components/personal-observatory";
import SolarSystemExplorer from "@/components/solar-system-explorer";
import ScienceAcademy from "@/components/science-academy";
import ExoplanetEuExplorer from "@/components/exoplanet-eu-explorer";
import ScientificWorkbench from "@/components/scientific-workbench";
import CatalogueCrosscheck from "@/components/catalogue-crosscheck";

const UniverseScene = dynamic(() => import("@/components/universe-scene"), { ssr: false });
const PAGE_SIZE = 100;
type Language = "en" | "pt";

const copy = {
  en: {
    navDiscoveries: "Discoveries", navSolar: "Solar System", navAcademy: "Academy", navSources: "Data sources", archive: "Archive connected",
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
    navDiscoveries: "Descobertas", navSolar: "Sistema Solar", navAcademy: "Academia", navSources: "Fontes de dados", archive: "Arquivo ligado",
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

function formatDate(input: string, language: Language) {
  if (!input) return language === "pt" ? "À espera do arquivo" : "Awaiting archive";
  return new Intl.DateTimeFormat(language === "pt" ? "pt-PT" : "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(input));
}

function sourceDescription(source: CatalogSource, language: Language) {
  if (language !== "pt") return source.description;
  const descriptions: Record<string, string> = {
    "nasa-exoplanet-archive": "Exoplanetas confirmados e parâmetros publicados dos seus sistemas.",
    "esa-gaia": "Astrometria, posições, distâncias e propriedades das estrelas.",
    "nasa-tess-mast": "Observações da missão e produtos de curvas de luz.",
    "simbad": "Identificações cruzadas e referências de objetos astronómicos.",
  };
  return descriptions[source.id] ?? source.description;
}

function sourceDataType(type: string, language: Language) {
  if (language !== "pt") return type;
  const labels: Record<string, string> = {
    "Exoplanets": "Exoplanetas", "Host stars": "Estrelas hospedeiras",
    "Orbital parameters": "Parâmetros orbitais", "Stars": "Estrelas",
    "Astrometry": "Astrometria", "Distances": "Distâncias",
    "Observations": "Observações", "Light curves": "Curvas de luz",
    "Candidate follow-up": "Acompanhamento de candidatos",
    "Object identifiers": "Identificadores de objetos",
    "References": "Referências", "Object types": "Tipos de objeto",
  };
  return labels[type] ?? type;
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [planets, setPlanets] = useState<Exoplanet[]>([]);
  const [sources, setSources] = useState<CatalogSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("all");
  const [radiusBand, setRadiusBand] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selected, setSelected] = useState<Exoplanet | null>(null);
  const [publications, setPublications] = useState<PlanetPublication[]>([]);
  const [publicationsLoading, setPublicationsLoading] = useState(false);
  const [publicationsError, setPublicationsError] = useState("");
  const [sourceTime, setSourceTime] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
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
          ?? rows.find((planet) => planet.pl_name === "TRAPPIST-1 e") ?? rows[0] ?? null);
        setSourceTime(data.retrievedAt ?? "");
        setHasMore(Boolean(data.hasMore));
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load the catalog.");
        setPlanets([]);
        setHasMore(false);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search]);

  useEffect(() => {
    if (!selected?.pl_name) {
      setPublications([]);
      return;
    }
    const controller = new AbortController();
    setPublicationsLoading(true);
    setPublicationsError("");
    fetch(`/api/planet-references?name=${encodeURIComponent(selected.pl_name)}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load publication references.");
        return data;
      })
      .then((data) => setPublications(Array.isArray(data.references) ? data.references as PlanetPublication[] : []))
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setPublications([]);
        setPublicationsError(cause instanceof Error ? cause.message : "Could not load publication references.");
      })
      .finally(() => { if (!controller.signal.aborted) setPublicationsLoading(false); });
    return () => controller.abort();
  }, [selected?.pl_name]);

  const methods = useMemo(
    () => Array.from(new Set(planets.map((planet) => planet.discoverymethod).filter(Boolean))).sort() as string[],
    [planets],
  );
  const filtered = useMemo(() => {
    const rows = planets.filter((planet) => {
      if (method !== "all" && planet.discoverymethod !== method) return false;
      if (radiusBand === "compact") return planet.pl_rade != null && planet.pl_rade <= 1.25;
      if (radiusBand === "intermediate") return planet.pl_rade != null && planet.pl_rade > 1.25 && planet.pl_rade <= 2;
      if (radiusBand === "larger") return planet.pl_rade != null && planet.pl_rade > 2;
      return true;
    });
    return [...rows].sort((a, b) => {
      if (sortBy === "radiusAsc") return (a.pl_rade ?? Number.POSITIVE_INFINITY) - (b.pl_rade ?? Number.POSITIVE_INFINITY);
      if (sortBy === "radiusDesc") return (b.pl_rade ?? Number.NEGATIVE_INFINITY) - (a.pl_rade ?? Number.NEGATIVE_INFINITY);
      if (sortBy === "periodAsc") return (a.pl_orbper ?? Number.POSITIVE_INFINITY) - (b.pl_orbper ?? Number.POSITIVE_INFINITY);
      return (b.disc_year ?? 0) - (a.disc_year ?? 0) || a.pl_name.localeCompare(b.pl_name);
    });
  }, [planets, method, radiusBand, sortBy]);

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
    } finally { setLoadingMore(false); }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Exoplanets home"><span className="brand-mark" /> EXOPLANETS</a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#discoveries">{t.navDiscoveries}</a>
          <a href="#exoplanet-eu">Exoplanet.eu</a>
          <a href="#solar-system">{t.navSolar}</a>
          <a href="#academy">{t.navAcademy}</a>
          <a href="#data-sources">{t.navSources}</a>
        </nav>
        <div className="top-actions">
          <span className="archive-indicator"><i className="live-dot" /> {t.archive}</span>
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
          <button className="outline-button" onClick={() => document.getElementById("discoveries")?.scrollIntoView({ behavior: "smooth" })}>{t.explore} <ArrowDownRight size={14} /></button>
        </aside>
      </section>

      <PersonalObservatory planet={selected} language={language} onSelect={async (planetName) => {
        let match = planets.find((planet) => planet.pl_name === planetName);
        if (!match) {
          try {
            const response = await fetch(`/api/exoplanets?q=${encodeURIComponent(planetName)}&page=1&pageSize=100`);
            if (!response.ok) return;
            const data = await response.json();
            match = (Array.isArray(data.planets) ? data.planets as Exoplanet[] : [])
              .find((planet) => planet.pl_name === planetName);
          } catch {
            return;
          }
        }
        if (match) {
          setSelected(match);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }} />

      <SystemAtlas
        planet={selected}
        language={language}
        onSelect={(item) => {
          const match = planets.find((candidate) => candidate.pl_name === item.pl_name);
          setSelected(match ?? item);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <ExoplanetEuExplorer language={language} />

      <CatalogueCrosscheck language={language} />

      <SolarSystemExplorer language={language} />

      <InterstellarLab planet={selected} language={language} />

      <ScienceAcademy language={language} />

      <StellarSystemDirectory planets={planets} language={language} onSelect={(planet) => { setSelected(planet); window.scrollTo({ top: 0, behavior: "smooth" }); }} />

      <section className="selected-science" aria-labelledby="selected-science-title">
        <div className="selected-science-heading">
          <div className="section-kicker"><BookOpen size={14} /> {t.sciencePanelTitle}</div>
          <h2 className="section-title" id="selected-science-title">{selected?.pl_name ?? t.exploreCatalog}</h2>
          <p className="section-description">{t.sciencePanelIntro}</p>
        </div>
        <div className="measurement-grid">
          <article className="measurement-card">
            <span>{t.mass}</span><strong>{value(selected?.pl_bmasse, 2)} <small>M⊕</small></strong><p>{t.massHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.density}</span><strong>{value(selected?.pl_dens, 2)} <small>g/cm³</small></strong><p>{t.densityHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.transitDepth}</span><strong>{value(selected?.pl_trandep, 4)} <small>%</small></strong><p>{t.transitDepthHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.transitDuration}</span><strong>{value(selected?.pl_trandur, 3)} <small>h</small></strong><p>{t.transitDurationHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.radialVelocity}</span><strong>{value(selected?.pl_rvamp, 2)} <small>m/s</small></strong><p>{t.radialVelocityHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.equilibriumTemp}</span><strong>{value(selected?.pl_eqt, 0)} <small>K</small></strong><p>{t.equilibriumHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.stellarTemp}</span><strong>{value(selected?.st_teff, 0)} <small>K</small></strong><p>{t.stellarTempHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.orbitSize}</span><strong>{value(selected?.pl_orbsmax, 3)} <small>AU</small></strong><p>{t.orbitHelp}</p>
          </article>
          <article className="measurement-card">
            <span>{t.incidentFlux}</span><strong>{value(selected?.pl_insol, 2)} <small>S⊕</small></strong><p>{t.fluxHelp}</p>
          </article>
        </div>
        <div className="system-facts">
          <div><span>{t.stellarType}</span><strong>{selected?.st_spectype || t.unavailable}</strong></div>
          <div><span>{t.discoveryFacility}</span><strong>{selected?.disc_facility || t.unavailable}</strong></div>
          <div><span>{t.systemPlanets}</span><strong>{selected?.sy_pnum ?? "—"}</strong></div>
          <div><span>{t.systemStars}</span><strong>{selected?.sy_snum ?? "—"}</strong></div>
          <div><span>{t.massProvenance}</span><strong>{selected?.pl_bmassprov || t.unavailable}</strong></div>
          <div><span>{t.transitFlag}</span><strong>{selected?.pl_tranflag === 1 ? t.yes : selected?.pl_tranflag === 0 ? t.no : "—"}</strong></div>
          <div><span>{t.radialVelocityFlag}</span><strong>{selected?.pl_rvflag === 1 ? t.yes : selected?.pl_rvflag === 0 ? t.no : "—"}</strong></div>
        </div>
      </section>

      <section className="research-section" aria-labelledby="research-title">
        <div className="research-heading">
          <div className="section-kicker"><BookOpen size={14} /> {t.researchTitle}</div>
          <h2 className="section-title" id="research-title">{selected?.pl_name ?? t.exploreCatalog}</h2>
          <p className="section-description">{t.researchIntro}</p>
        </div>
        {publicationsLoading ? <div className="research-state">{t.loadingReferences}</div>
          : publicationsError ? <div className="catalog-error" role="alert">{t.referencesError}</div>
          : publications.length === 0 ? <div className="research-state">{t.noReferences}</div>
          : <>
            {publications[0]?.disc_refname && <article className="discovery-publication">
              <div><span className="research-label">{t.discoveryPaper}</span><strong>{publications[0].disc_refname}</strong>
                <small>{publications[0].disc_pubdate || (publications[0].disc_year ? String(publications[0].disc_year) : "—")}</small></div>
              <a href={`https://ui.adsabs.harvard.edu/search/q=${encodeURIComponent(`bibcode:${publications[0].disc_refname}`)}`} target="_blank" rel="noreferrer">{t.openAds} <ArrowDownRight size={13} /></a>
            </article>}
            <div className="publication-list">
              {publications.map((publication, index) => {
                const reference = publication.pl_refname;
                const publicationDate = publication.pl_pubdate || publication.releasedate || "";
                const adsUrl = reference
                  ? `https://ui.adsabs.harvard.edu/search/q=${encodeURIComponent(`bibcode:${reference}`)}`
                  : "";
                return <article className="publication-card" key={`${reference ?? "reference"}-${publicationDate}-${index}`}>
                  <div className="publication-card-top"><span className="research-label">{t.parameterStudies}</span>
                    {publication.default_flag === 1 && <span className="preferred-tag">{t.preferredSet}</span>}</div>
                  <strong>{reference || t.unavailable}</strong>
                  <div className="publication-meta">
                    <span>{t.publicationDate}: {publicationDate || "—"}</span>
                    {publication.disc_facility && <span>{t.facility}: {publication.disc_facility}</span>}
                    {publication.disc_telescope && <span>{t.telescope}: {publication.disc_telescope}</span>}
                    {publication.disc_instrument && <span>{t.instrument}: {publication.disc_instrument}</span>}
                  </div>
                  <div className="publication-parameters">
                    {publication.pl_orbper != null && <span><small>{t.orbitalPeriod}</small><strong>{value(publication.pl_orbper, 4)} d</strong></span>}
                    {publication.pl_rade != null && <span><small>{t.radius}</small><strong>{value(publication.pl_rade, 3)} R⊕</strong></span>}
                    {publication.pl_bmasse != null && <span><small>{t.mass}</small><strong>{value(publication.pl_bmasse, 3)} M⊕</strong></span>}
                    {publication.pl_orbsmax != null && <span><small>{t.orbitSize}</small><strong>{value(publication.pl_orbsmax, 4)} AU</strong></span>}
                  </div>
                  {adsUrl && <a href={adsUrl} target="_blank" rel="noreferrer">{t.openAds} <ArrowDownRight size={13} /></a>}
                </article>;
              })}
            </div>
          </>}
      </section>

      <DiscoveryLab language={language} />

      <PlanetComparison planets={planets} language={language} initialPlanet={selected?.pl_name} />

      <ScientificWorkbench language={language} />

      <DiscoveryInsights language={language} />

      <section className="data-strip" aria-label="Catalog overview">
        <div className="data-cell"><div className="data-number">{planets.length.toLocaleString(language === "pt" ? "pt-PT" : "en-US")}</div><div className="data-caption">{t.worldsLoaded}</div></div>
        <div className="data-cell"><div className="data-number">{sources.filter((source) => source.status === "available").length || 1}</div><div className="data-caption">{t.connectedSource}</div></div>
        <div className="data-cell"><div className="data-number">{sources.filter((source) => source.status === "planned").length}</div><div className="data-caption">{t.roadmap}</div></div>
        <div className="data-cell"><div className="data-number"><span className="live-dot" /> NASA</div><div className="data-caption">{t.archiveLabel}</div></div>
      </section>

      <section className="guide-section" aria-labelledby="guide-title">
        <div className="guide-heading">
          <div className="section-kicker"><GraduationCap size={14} /> {t.guideEyebrow}</div>
          <h2 className="section-title" id="guide-title">{t.guideTitle}</h2>
          <p className="section-description">{t.guideIntro}</p>
        </div>
        <div className="guide-grid">
          <article className="guide-card"><span className="guide-icon"><Search size={17} /></span><h3>{t.step1Title}</h3><p>{t.step1}</p></article>
          <article className="guide-card"><span className="guide-icon"><Orbit size={17} /></span><h3>{t.step2Title}</h3><p>{t.step2}</p></article>
          <article className="guide-card"><span className="guide-icon"><Sparkles size={17} /></span><h3>{t.step3Title}</h3><p>{t.step3}</p></article>
          <article className="guide-card"><span className="guide-icon"><Database size={17} /></span><h3>{t.step4Title}</h3><p>{t.step4}</p></article>
        </div>
        <div className="science-note"><div className="science-note-title"><BookOpen size={16} /> {t.scienceNoteTitle}</div><p>{t.scienceNote}</p></div>
        <div className="glossary">
          <h3>{t.glossaryTitle}</h3>
          <div className="glossary-grid">
            <div><strong>{t.termExoplanet}</strong><p>{t.defExoplanet}</p></div>
            <div><strong>{t.termHost}</strong><p>{t.defHost}</p></div>
            <div><strong>{t.termLightYear}</strong><p>{t.defLightYear}</p></div>
            <div><strong>{t.termOrbital}</strong><p>{t.defOrbital}</p></div>
            <div><strong>{t.termRadius}</strong><p>{t.defRadius}</p></div>
          </div>
        </div>
      </section>

      <section className="content-section" id="discoveries">
        <div className="section-head">
          <div>
            <div className="section-kicker">{t.catalogEyebrow}</div>
            <h2 className="section-title">{t.catalogTitle}</h2>
            <p className="section-description">{t.catalogIntro}</p>
          </div>
          <label className="search-box">
            <Search size={16} />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t.searchPlaceholder} aria-label={t.searchLabel} />
            {searchInput && <button type="button" className="clear-search" onClick={() => setSearchInput("")} aria-label={language === "pt" ? "Limpar pesquisa" : "Clear search"}>×</button>}
          </label>
        </div>
        <div className="catalog-toolbar catalog-toolbar-expanded">
          <div className="catalog-count">{loading ? t.updating : `${filtered.length.toLocaleString(language === "pt" ? "pt-PT" : "en-US")} ${t.shown}`}</div>
          <label className="filter-select"><span>{t.method}</span><span className="select-control">
            <select value={method} onChange={(event) => setMethod(event.target.value)}>
              <option value="all">{t.allMethods}</option>
              {methods.map((item) => <option value={item} key={item}>{item}</option>)}
            </select><ChevronDown size={14} />
          </span></label>
          <label className="filter-select"><span>{t.sortBy}</span><span className="select-control">
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="newest">{t.newest}</option><option value="radiusAsc">{t.radiusAsc}</option>
              <option value="radiusDesc">{t.radiusDesc}</option><option value="periodAsc">{t.periodAsc}</option>
            </select><ChevronDown size={14} />
          </span></label>
        </div>
        <div className="radius-explorer">
          <div className="radius-explorer-label">{t.radiusBand}</div>
          <div className="radius-filter-chips" role="group" aria-label={t.radiusBand}>
            {[["all", t.allSizes], ["compact", t.compact], ["intermediate", t.intermediate], ["larger", t.larger]].map(([id, label]) => (
              <button type="button" key={id} className={radiusBand === id ? "radius-chip is-active" : "radius-chip"}
                onClick={() => setRadiusBand(id)} aria-pressed={radiusBand === id}>{label}</button>
            ))}
          </div>
          <p>{t.loadedNote}</p>
        </div>
        {error && <div className="catalog-error" role="alert">{error}</div>}
        {loading ? <div className="planet-grid" aria-label={t.updating}>{Array.from({ length: 6 }).map((_, index) => <div className="planet-skeleton" key={index} />)}</div>
          : filtered.length > 0 ? <div className="planet-grid">{filtered.map((planet) => (
            <button className={`planet-card ${selected?.pl_name === planet.pl_name ? "is-selected" : ""}`} key={planet.pl_name}
              onClick={() => { setSelected(planet); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              aria-pressed={selected?.pl_name === planet.pl_name}>
              <div className="planet-card-top"><span className="planet-orb" /><span className="status">{t.confirmedTag}</span>{selected?.pl_name === planet.pl_name && <span className="selected-tag">{language === "pt" ? "Selecionado" : "Selected"}</span>}</div>
              <div className="planet-name">{planet.pl_name}</div>
              <div className="planet-host">{planet.hostname ?? t.hostUnknown}</div>
              <div className="planet-meta"><span><strong>{value(planet.pl_rade)}</strong> R⊕</span><span><strong>{planet.disc_year ?? "—"}</strong> {t.discovered}</span></div>
              <div className="planet-method">{planet.discoverymethod ?? t.noMethod}</div>
            </button>
          ))}</div> : <div className="empty-state"><Search size={22} /><strong>{t.noWorlds}</strong><span>{t.trySearch}</span></div>}
        {hasMore && !loading && method === "all" && <div className="load-more-wrap"><button className="load-more-button" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? t.loadingMore : t.loadMore}{!loadingMore && <ChevronDown size={16} />}
        </button></div>}
        <div className="source-meta"><span><Database size={13} /> {t.sourceName}</span><span>{formatDate(sourceTime, language)}</span></div>
      </section>

      <section className="sources-section" id="data-sources">
        <div className="section-kicker">{t.buildEyebrow}</div>
        <h2 className="section-title">{t.sourceTitle}</h2>
        <p className="section-description">{t.sourceIntro}</p>
        <div className="source-grid">{sources.map((source) => (
          <article className={`source-card ${source.status === "available" ? "source-active" : ""}`} key={source.id}>
            <div className="source-card-top"><Database size={17} /><span className={`source-status ${source.status}`}>{source.status === "available" ? t.connected : t.planned}</span></div>
            <h3>{source.name}</h3><p>{sourceDescription(source, language)}</p>
            <div className="source-tags">{source.dataTypes.map((type) => <span key={type}>{sourceDataType(type, language)}</span>)}</div>
            <a href={source.url} target="_blank" rel="noreferrer">{t.exploreSource} <ArrowDownRight size={13} /></a>
          </article>
        ))}</div>
      </section>
      <footer className="footer"><span>{t.footer}</span><span><Sparkles size={12} /> {t.footerTag}</span></footer>
    </main>
  );
}
