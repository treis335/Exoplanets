import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;

const TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 100;

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export async function GET(request: NextRequest) {
  const page = boundedInteger(request.nextUrl.searchParams.get("page"), 1, 1, 10_000);
  const pageSize = boundedInteger(
    request.nextUrl.searchParams.get("pageSize"),
    DEFAULT_PAGE_SIZE,
    12,
    MAX_PAGE_SIZE,
  );
  const offset = (page - 1) * pageSize;
  const rawSearch = request.nextUrl.searchParams.get("q") ?? "";
  const search = rawSearch
    .trim()
    .slice(0, 64)
    .replace(/[^a-zA-Z0-9 ._+\-]/g, "")
    .toLowerCase();

  const filters = ["pl_controv_flag = 0"];
  if (search) {
    const term = search.replace(/'/g, "''");
    filters.push(
      `(LOWER(pl_name) LIKE '%${term}%' OR LOWER(hostname) LIKE '%${term}%' OR LOWER(discoverymethod) LIKE '%${term}%')`,
    );
  }

  const query = [
    `select top ${pageSize} pl_name,hostname,discoverymethod,disc_year,disc_facility,pl_rade,pl_bmasse,pl_dens,pl_orbper,pl_orbsmax,pl_insol,sy_dist,sy_snum,sy_pnum,st_teff,st_rad,st_spectype,pl_eqt,pl_trandep,pl_trandur,pl_rvamp,pl_tranflag,pl_rvflag,pl_bmassprov`,
    "from pscomppars",
    `where ${filters.join(" and ")}`,
    "order by disc_year desc, pl_name asc",
    `offset ${offset}`,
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
      return NextResponse.json(
        { error: "NASA Exoplanet Archive is temporarily unavailable." },
        { status: 502 },
      );
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      return NextResponse.json({ error: "The NASA archive returned an unexpected response." }, { status: 502 });
    }

    return NextResponse.json({
      source: "NASA Exoplanet Archive",
      sourceId: "nasa-exoplanet-archive",
      retrievedAt: new Date().toISOString(),
      page,
      pageSize,
      count: data.length,
      hasMore: data.length === pageSize,
      planets: data,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut ? "NASA archive request timed out. Please try again." : "Could not retrieve exoplanet data." },
      { status: 500 },
    );
  }
}
