import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;
export const maxDuration = 30;

const TAP_URLS = [
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
  "https://exoplanetarchive.nexsci.services/TAP/sync",
];
const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 100;
const MAX_RESULTS = 10_000;

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export async function GET(request: NextRequest) {
  const page = boundedInteger(request.nextUrl.searchParams.get("page"), 1, 1, 100);
  const pageSize = boundedInteger(request.nextUrl.searchParams.get("pageSize"), DEFAULT_PAGE_SIZE, 12, MAX_PAGE_SIZE);
  const offset = (page - 1) * pageSize;
  const rawSearch = request.nextUrl.searchParams.get("q") ?? "";
  const search = rawSearch.trim().slice(0, 64).replace(/[^a-zA-Z0-9 ._+\-]/g, "").toLowerCase();

  const filters = ["pl_controv_flag = 0"];
  if (search) {
    const term = search.replace(/'/g, "''");
    filters.push(`(LOWER(pl_name) LIKE '%${term}%' OR LOWER(hostname) LIKE '%${term}%' OR LOWER(discoverymethod) LIKE '%${term}%')`);
  }

  // TAP/ADQL uses TOP for bounded results; OFFSET is not portable across TAP services.
  // Fetch through the requested page, then slice locally to keep numbered pagination stable.
  const fetchLimit = Math.min(MAX_RESULTS + 1, offset + pageSize + 1);
  const query = [
    `select top ${fetchLimit} pl_name,hostname,discoverymethod,disc_year,disc_facility,pl_rade,pl_bmasse,pl_dens,pl_orbper,pl_orbsmax,pl_insol,sy_dist,sy_snum,sy_pnum,st_teff,st_rad,st_spectype,pl_eqt,pl_trandep,pl_trandur,pl_rvamp,pl_tranflag,pl_rvflag,pl_bmassprov`,
    "from pscomppars",
    `where ${filters.join(" and ")}`,
    "order by disc_year desc, pl_name asc",
  ].join(" ");

  const failures: string[] = [];
  for (const endpoint of TAP_URLS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("query", query);
      url.searchParams.set("format", "json");
      const response = await fetch(url, {
        next: { revalidate: 43200 },
        signal: AbortSignal.timeout(12_000),
        headers: { Accept: "application/json", "User-Agent": "ExoplanetsExplorer/1.0" },
      });
      if (!response.ok) {
        failures.push(`${new URL(endpoint).hostname}: HTTP ${response.status}`);
        continue;
      }

      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        failures.push(`${new URL(endpoint).hostname}: unexpected response format`);
        continue;
      }

      const planets = data.slice(offset, offset + pageSize);
      return NextResponse.json({
        source: "NASA Exoplanet Archive",
        sourceId: "nasa-exoplanet-archive",
        retrievedAt: new Date().toISOString(),
        page,
        pageSize,
        count: planets.length,
        hasMore: offset + pageSize < MAX_RESULTS && data.length > offset + pageSize,
        planets,
      });
    } catch (error) {
      failures.push(`${new URL(endpoint).hostname}: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  console.error("[api/exoplanets] All NASA TAP endpoints failed", failures);
  return NextResponse.json(
    { error: "NASA Exoplanet Archive is temporarily unavailable. The 3D observatory remains available in reference mode." },
    { status: 503 },
  );
}
