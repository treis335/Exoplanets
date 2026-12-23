import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;
export const maxDuration = 25;

const TAP_URLS = [
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
  "https://exoplanetarchive.nexsci.services/TAP/sync",
];

export async function GET(request: NextRequest) {
  const hostname = (request.nextUrl.searchParams.get("host") ?? "").trim().slice(0, 120);
  if (!hostname || !/^[a-zA-Z0-9 ._+\-]+$/.test(hostname)) {
    return NextResponse.json({ error: "A valid host-star name is required." }, { status: 400 });
  }

  const escaped = hostname.replace(/'/g, "''");
  const query = [
    "select pl_name,hostname,pl_rade,pl_orbper,pl_orbsmax,pl_bmasse,pl_eqt,disc_year,st_teff,st_rad,st_spectype,sy_dist,sy_snum,sy_pnum",
    "from pscomppars",
    `where pl_controv_flag = 0 and hostname = '${escaped}'`,
    "order by pl_orbsmax asc",
  ].join(" ");

  const failures: string[] = [];
  for (const endpoint of TAP_URLS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("query", query);
      url.searchParams.set("format", "json");
      const response = await fetch(url, {
        next: { revalidate: 43200 },
        signal: AbortSignal.timeout(10_000),
        headers: { Accept: "application/json", "User-Agent": "ExoplanetsExplorer/1.0" },
      });
      if (!response.ok) {
        failures.push(`${new URL(endpoint).hostname}: HTTP ${response.status}`);
        continue;
      }
      const planets: unknown = await response.json();
      if (!Array.isArray(planets)) {
        failures.push(`${new URL(endpoint).hostname}: unexpected response format`);
        continue;
      }
      return NextResponse.json({
        source: "NASA Exoplanet Archive",
        retrievedAt: new Date().toISOString(),
        hostname,
        count: planets.length,
        planets,
      });
    } catch (error) {
      failures.push(`${new URL(endpoint).hostname}: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  console.error("[api/system] All NASA TAP endpoints failed", failures);
  return NextResponse.json({ error: "NASA system data is temporarily unavailable." }, { status: 503 });
}
