import { NextResponse } from "next/server";

export const revalidate = 60 * 60 * 12;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

export async function GET() {
  const query = [
    "select pl_name,hostname,discoverymethod,disc_year,pl_rade,pl_bmasse,pl_orbper,sy_dist,sy_snum,sy_pnum,st_teff,pl_eqt",
    "from pscomppars",
    "where default_flag = 1",
    "order by disc_year desc",
    "fetch first 120 rows only",
  ].join(" ");

  try {
    const url = new URL(TAP_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("format", "json");

    const response = await fetch(url, {
      next: { revalidate: 60 * 60 * 12 },
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return NextResponse.json({ error: "NASA archive is temporarily unavailable." }, { status: 502 });
    }

    const data = await response.json();
    return NextResponse.json({
      source: "NASA Exoplanet Archive",
      retrievedAt: new Date().toISOString(),
      count: Array.isArray(data) ? data.length : 0,
      planets: data,
    });
  } catch {
    return NextResponse.json({ error: "Could not retrieve exoplanet data." }, { status: 500 });
  }
}
