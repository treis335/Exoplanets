import { NextResponse } from "next/server";

export const revalidate = 43200;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

async function tap(query: string) {
  const url = new URL(TAP_URL);
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  const response = await fetch(url, {
    next: { revalidate: 43200 },
    signal: AbortSignal.timeout(20_000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`NASA TAP returned ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Unexpected NASA TAP response");
  return data as Array<Record<string, unknown>>;
}

export async function GET() {
  try {
    const [yearRows, methodRows] = await Promise.all([
      tap("select disc_year, count(*) as planet_count from pscomppars where pl_controv_flag = 0 and disc_year is not null group by disc_year order by disc_year asc"),
      tap("select top 12 discoverymethod, count(*) as planet_count from pscomppars where pl_controv_flag = 0 and discoverymethod is not null group by discoverymethod order by planet_count desc"),
    ]);

    const years = yearRows
      .map((row) => ({ year: Number(row.disc_year), count: Number(row.planet_count) }))
      .filter((row) => Number.isInteger(row.year) && Number.isFinite(row.count) && row.count >= 0)
      .sort((a, b) => a.year - b.year);
    const methods = methodRows
      .map((row) => ({ method: String(row.discoverymethod ?? ""), count: Number(row.planet_count) }))
      .filter((row) => row.method && Number.isFinite(row.count) && row.count >= 0);

    return NextResponse.json({
      source: "NASA Exoplanet Archive · PSCompPars",
      retrievedAt: new Date().toISOString(),
      years,
      methods,
      totalByYear: years.reduce((sum, row) => sum + row.count, 0),
    });
  } catch {
    return NextResponse.json(
      { error: "Discovery statistics are temporarily unavailable from the NASA Exoplanet Archive." },
      { status: 502 },
    );
  }
}
