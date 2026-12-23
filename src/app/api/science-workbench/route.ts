import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const RESULT_LIMIT = 2000;

function readNumber(params: URLSearchParams, key: string, maximum: number) {
  const raw = params.get(key);
  if (raw == null || raw.trim() === "") return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > maximum) return null;
  return value;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const massMin = readNumber(params, "massMin", 1000);
  const massMax = readNumber(params, "massMax", 1000);
  const periodMin = readNumber(params, "periodMin", 10_000_000);
  const periodMax = readNumber(params, "periodMax", 10_000_000);
  const tempMin = readNumber(params, "tempMin", 10_000);
  const tempMax = readNumber(params, "tempMax", 10_000);

  if ([massMin, massMax, periodMin, periodMax, tempMin, tempMax].some((value) => value === null)) {
    return NextResponse.json({ error: "Numeric filters are outside the supported range." }, { status: 400 });
  }
  if ((massMin != null && massMax != null && massMin > massMax)
    || (periodMin != null && periodMax != null && periodMin > periodMax)
    || (tempMin != null && tempMax != null && tempMin > tempMax)) {
    return NextResponse.json({ error: "Each minimum must be less than or equal to its maximum." }, { status: 400 });
  }

  const method = (params.get("method") ?? "").trim().slice(0, 80);
  if (method && !/^[a-zA-Z0-9 ()/+,.-]+$/.test(method)) {
    return NextResponse.json({ error: "Invalid discovery method." }, { status: 400 });
  }

  const filters = ["pl_controv_flag = 0"];
  if (massMin != null) filters.push(`pl_bmasse >= ${massMin}`);
  if (massMax != null) filters.push(`pl_bmasse <= ${massMax}`);
  if (periodMin != null) filters.push(`pl_orbper >= ${periodMin}`);
  if (periodMax != null) filters.push(`pl_orbper <= ${periodMax}`);
  if (tempMin != null) filters.push(`pl_eqt >= ${tempMin}`);
  if (tempMax != null) filters.push(`pl_eqt <= ${tempMax}`);
  if (method) filters.push(`discoverymethod = '${method.replace(/'/g, "''")}'`);

  const query = [
    `select top ${RESULT_LIMIT} pl_name,hostname,discoverymethod,disc_year,pl_bmasse,pl_rade,pl_orbper,pl_orbsmax,pl_eqt,st_teff,st_spectype,pl_bmassprov,sy_pnum,sy_snum`,
    "from pscomppars",
    `where ${filters.join(" and ")}`,
    "order by pl_name asc",
  ].join(" ");

  try {
    const url = new URL(TAP_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("format", "json");
    const response = await fetch(url, {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(25_000),
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return NextResponse.json({ error: `NASA TAP returned status ${response.status}.` }, { status: 502 });
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      return NextResponse.json({ error: "NASA returned an unexpected data format." }, { status: 502 });
    }

    return NextResponse.json({
      source: "NASA Exoplanet Archive · PSCompPars",
      sourceUrl: "https://exoplanetarchive.ipac.caltech.edu/",
      catalogue: "PSCompPars",
      retrievedAt: new Date().toISOString(),
      appliedFilters: { massMin, massMax, periodMin, periodMax, tempMin, tempMax, method: method || null },
      limit: RESULT_LIMIT,
      truncated: data.length === RESULT_LIMIT,
      count: data.length,
      planets: data,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut ? "NASA TAP request timed out. Try a narrower filter." : "Could not retrieve NASA catalogue data." },
      { status: 502 },
    );
  }
}
