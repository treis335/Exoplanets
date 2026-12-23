import { NextRequest, NextResponse } from "next/server";
import { numberField, normalizeNasaRow, readCatalogue } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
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

  try {
    const snapshot = await readCatalogue("nasa");
    const matching = snapshot.records.filter((row) => {
      if (row.pl_controv_flag && row.pl_controv_flag !== "0") return false;
      const mass = numberField(row, "pl_bmasse");
      const period = numberField(row, "pl_orbper");
      const temperature = numberField(row, "pl_eqt");
      if (massMin != null && (mass == null || mass < massMin)) return false;
      if (massMax != null && (mass == null || mass > massMax)) return false;
      if (periodMin != null && (period == null || period < periodMin)) return false;
      if (periodMax != null && (period == null || period > periodMax)) return false;
      if (tempMin != null && (temperature == null || temperature < tempMin)) return false;
      if (tempMax != null && (temperature == null || temperature > tempMax)) return false;
      if (method && row.discoverymethod !== method) return false;
      return true;
    });
    const planets = matching.slice(0, RESULT_LIMIT).map(normalizeNasaRow);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceUrl: snapshot.sourceUrl,
      catalogue: "PSCompPars",
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      appliedFilters: { massMin, massMax, periodMin, periodMax, tempMin, tempMax, method: method || null },
      limit: RESULT_LIMIT,
      truncated: matching.length > RESULT_LIMIT,
      count: planets.length,
      planets,
    });
  } catch (error) {
    console.error("[api/science-workbench] Internal NASA library could not be read", error);
    return NextResponse.json({ error: "The internal NASA library is not available yet." }, { status: 503 });
  }
}
