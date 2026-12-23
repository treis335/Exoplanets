"use client";

import { useEffect, useState } from "react";
import type { Exoplanet } from "@/lib/catalog/types";
import GalacticObservatory from "@/components/galactic-observatory";

type Language = "en" | "pt";

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [planets, setPlanets] = useState<Exoplanet[]>([]);
  const [selected, setSelected] = useState<Exoplanet | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);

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
    async function loadLibrary() {
      let page = 1;
      let hasMore = true;
      let accumulated: Exoplanet[] = [];
      while (hasMore && !controller.signal.aborted) {
        const response = await fetch(`/api/exoplanets?page=${page}&pageSize=1000`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "The internal astronomy library is unavailable.");
        const batch = Array.isArray(data.planets) ? data.planets as Exoplanet[] : [];
        if (page === 1 && batch.length === 0) throw new Error("The astronomy library contains no records yet.");
        accumulated = accumulated.concat(batch);
        setPlanets(accumulated);
        if (page === 1) {
          setTotal(Number(data.total ?? accumulated.length));
          setSelected(accumulated.find((planet) => planet.pl_name === "TRAPPIST-1 e") ?? accumulated[0]);
          setLoading(false);
        }
        hasMore = Boolean(data.hasMore);
        page += 1;
        setLoadingMore(hasMore);
      }
    }
    loadLibrary().catch((cause: unknown) => {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "The astronomy library is unavailable.");
    }).finally(() => {
      if (!controller.signal.aborted) { setLoading(false); setLoadingMore(false); }
    });
    return () => controller.abort();
  }, []);

  return <GalacticObservatory
    language={language}
    onLanguage={setLanguage}
    planets={planets}
    selected={selected}
    onSelect={setSelected}
    loading={loading}
    loadingMore={loadingMore}
    error={error}
    total={total}
  />;
}
