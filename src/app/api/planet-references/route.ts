import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const MAX_REFERENCES = 20;

export async function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("name") ?? "").trim().slice(0, 100);
  if (!name || !/^[a-zA-Z0-9 ._+\-]+$/.test(name)) {
    return NextResponse.json({ error: "A valid exoplanet name is required." }, { status: 400 });
  }

  const escaped = name.replace(/'/g, "''");
  const query = [
    `select top ${MAX_REFERENCES} pl_name,hostname,default_flag,pl_refname,pl_pubdate,releasedate,disc_refname,disc_pubdate,discoverymethod,disc_year,disc_facility,disc_telescope,disc_instrument,pl_orbper,pl_rade,pl_bmasse,pl_orbsmax`,
    "from ps",
    `where pl_controv_flag = 0 and pl_name = '${escaped}'`,
    "order by default_flag desc, pl_pubdate desc",
  ].join(" ");

  try {
    const url = new URL(TAP_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("format", "json");
    const response = await fetch(url, {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(20_000),
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return NextResponse.json({ error: "NASA Exoplanet Archive is temporarily unavailable." }, { status: 502 });
    }

    const references: unknown = await response.json();
    if (!Array.isArray(references)) {
      return NextResponse.json({ error: "The NASA archive returned an unexpected response." }, { status: 502 });
    }

    return NextResponse.json({
      source: "NASA Exoplanet Archive · Planetary Systems (PS)",
      retrievedAt: new Date().toISOString(),
      planet: name,
      count: references.length,
      references,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut ? "NASA publication lookup timed out." : "Could not retrieve publication references." },
      { status: 500 },
    );
  }
}
