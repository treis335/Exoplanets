import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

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

  try {
    const url = new URL(TAP_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("format", "json");
    const response = await fetch(url, {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(20000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return NextResponse.json({ error: "NASA Exoplanet Archive is temporarily unavailable." }, { status: 502 });
    }
    const planets: unknown = await response.json();
    if (!Array.isArray(planets)) {
      return NextResponse.json({ error: "The NASA archive returned an unexpected response." }, { status: 502 });
    }
    return NextResponse.json({
      source: "NASA Exoplanet Archive",
      retrievedAt: new Date().toISOString(),
      hostname,
      count: planets.length,
      planets,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut ? "NASA system lookup timed out." : "Could not retrieve this planetary system." },
      { status: 500 },
    );
  }
}
