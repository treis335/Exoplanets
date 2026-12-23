import { NextRequest, NextResponse } from "next/server";

export const revalidate = 43200;

const CATALOGUE_URL = "https://exoplanet.eu/catalog/csv/";
const PAGE_SIZE_MAX = 60;

type CsvPlanet = {
  name: string;
  planet_status: string;
  mass?: number;
  mass_error_min?: number;
  mass_error_max?: number;
  mass_sini?: number;
  radius?: number;
  radius_error_min?: number;
  radius_error_max?: number;
  orbital_period?: number;
  semi_major_axis?: number;
  eccentricity?: number;
  discovered?: number;
  updated?: string;
  publication?: string;
  detection_type?: string;
  mass_measurement_type?: string;
  radius_measurement_type?: string;
  alternate_names?: string;
  molecules?: string;
  star_name?: string;
  ra?: number;
  dec?: number;
  star_distance?: number;
  star_distance_error_min?: number;
  star_distance_error_max?: number;
  star_mass?: number;
  star_radius?: number;
  star_sp_type?: string;
  star_age?: number;
  star_teff?: number;
  mass_sini?: number;
  raw: Record<string, string>;
};

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell); cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && input[index + 1] === "\n") index += 1;
      row.push(cell); cell = "";
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function numberOrUndefined(value: string | undefined): number | undefined {
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function mapRows(csv: string): CsvPlanet[] {
  const [header = [], ...records] = parseCsv(csv);
  const index = new Map(header.map((name, position) => [name.trim(), position]));
  if (!index.has("name")) throw new Error("Unexpected Exoplanet.eu CSV schema.");
  const get = (record: string[], key: string) => record[index.get(key) ?? -1]?.trim() ?? "";
  const numeric = (record: string[], key: string) => numberOrUndefined(get(record, key));
  return records.map((record) => ({
    name: get(record, "name"),
    planet_status: get(record, "planet_status"),
    mass: numeric(record, "mass"),
    mass_error_min: numeric(record, "mass_error_min"),
    mass_error_max: numeric(record, "mass_error_max"),
    mass_sini: numeric(record, "mass_sini"),
    radius: numeric(record, "radius"),
    radius_error_min: numeric(record, "radius_error_min"),
    radius_error_max: numeric(record, "radius_error_max"),
    orbital_period: numeric(record, "orbital_period"),
    semi_major_axis: numeric(record, "semi_major_axis"),
    eccentricity: numeric(record, "eccentricity"),
    discovered: numeric(record, "discovered"),
    updated: get(record, "updated") || undefined,
    publication: get(record, "publication") || undefined,
    detection_type: get(record, "detection_type") || undefined,
    mass_measurement_type: get(record, "mass_measurement_type") || undefined,
    radius_measurement_type: get(record, "radius_measurement_type") || undefined,
    alternate_names: get(record, "alternate_names") || undefined,
    molecules: get(record, "molecules") || undefined,
    star_name: get(record, "star_name") || undefined,
    ra: numeric(record, "ra"),
    dec: numeric(record, "dec"),
    star_distance: numeric(record, "star_distance"),
    star_distance_error_min: numeric(record, "star_distance_error_min"),
    star_distance_error_max: numeric(record, "star_distance_error_max"),
    star_mass: numeric(record, "star_mass"),
    star_radius: numeric(record, "star_radius"),
    star_sp_type: get(record, "star_sp_type") || undefined,
    star_age: numeric(record, "star_age"),
    star_teff: numeric(record, "star_teff"),
    mass_sini: numeric(record, "mass_sini"),
    raw: Object.fromEntries(header.map((key, position) => [key.trim(), record[position] ?? ""])),
  })).filter((planet) => planet.name);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = boundedInteger(params.get("page"), 1, 1, 10000);
  const pageSize = boundedInteger(params.get("pageSize"), 30, 12, PAGE_SIZE_MAX);
  const status = (params.get("status") ?? "all").toLowerCase();
  const query = (params.get("q") ?? "").trim().slice(0, 80).toLocaleLowerCase();

  try {
    const response = await fetch(CATALOGUE_URL, {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(30000),
      headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Exoplanet.eu catalogue is temporarily unavailable." }, { status: 502 });
    }
    const csv = await response.text();
    const catalogue = mapRows(csv);
    const filtered = catalogue.filter((planet) => {
      const matchesStatus = status === "all" || planet.planet_status.toLowerCase() === status;
      const searchable = [planet.name, planet.star_name, planet.alternate_names, planet.detection_type]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesStatus && (!query || searchable.includes(query));
    });
    const offset = (page - 1) * pageSize;
    return NextResponse.json({
      source: "Exoplanet.eu — The Extrasolar Planets Encyclopaedia",
      sourceId: "exoplanet-eu",
      sourceUrl: "https://exoplanet.eu/catalog/",
      retrievedAt: new Date().toISOString(),
      total: filtered.length,
      catalogueTotal: catalogue.length,
      page,
      pageSize,
      hasMore: offset + pageSize < filtered.length,
      planets: filtered.slice(offset, offset + pageSize),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut ? "Exoplanet.eu catalogue request timed out." : "Could not retrieve the Exoplanet.eu catalogue.",
    }, { status: 502 });
  }
}
