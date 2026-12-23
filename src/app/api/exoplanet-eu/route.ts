import { NextRequest, NextResponse } from "next/server";
import { readCatalogue } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function mapPlanet(row: Record<string, string>) {
  const value = (key: string) => row[key] ?? "";
  const number = (key: string) => {
    const raw = value(key);
    const parsed = Number(raw);
    return raw.trim() && Number.isFinite(parsed) ? parsed : undefined;
  };
  return {
    name: value("name"),
    planet_status: value("planet_status"),
    mass: number("mass"),
    mass_error_min: number("mass_error_min"),
    mass_error_max: number("mass_error_max"),
    mass_sini: number("mass_sini"),
    radius: number("radius"),
    radius_error_min: number("radius_error_min"),
    radius_error_max: number("radius_error_max"),
    orbital_period: number("orbital_period"),
    semi_major_axis: number("semi_major_axis"),
    eccentricity: number("eccentricity"),
    discovered: number("discovered"),
    updated: value("updated") || undefined,
    publication: value("publication") || undefined,
    detection_type: value("detection_type") || undefined,
    mass_measurement_type: value("mass_measurement_type") || undefined,
    radius_measurement_type: value("radius_measurement_type") || undefined,
    alternate_names: value("alternate_names") || undefined,
    molecules: value("molecules") || undefined,
    star_name: value("star_name") || undefined,
    ra: number("ra"),
    dec: number("dec"),
    star_distance: number("star_distance"),
    star_distance_error_min: number("star_distance_error_min"),
    star_distance_error_max: number("star_distance_error_max"),
    star_mass: number("star_mass"),
    star_radius: number("star_radius"),
    star_sp_type: value("star_sp_type") || undefined,
    star_age: number("star_age"),
    star_teff: number("star_teff"),
    raw: row,
  };
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const page = boundedInteger(params.get("page"), 1, 1, 10000);
    const pageSize = boundedInteger(params.get("pageSize"), 30, 12, 60);
    const status = (params.get("status") ?? "all").toLocaleLowerCase();
    const query = (params.get("q") ?? "").trim().slice(0, 80).toLocaleLowerCase();
    const snapshot = await readCatalogue("exoplanet-eu");
    const matching = snapshot.records.filter((row) => {
      const rowStatus = (row.planet_status ?? "").toLocaleLowerCase();
      const matchesStatus = status === "all" || rowStatus === status;
      const searchable = [row.name, row.star_name, row.alternate_names, row.detection_type]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesStatus && (!query || searchable.includes(query));
    });
    const offset = (page - 1) * pageSize;
    const planets = matching.slice(offset, offset + pageSize).map(mapPlanet);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceId: snapshot.sourceId,
      sourceUrl: snapshot.sourceUrl,
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      total: matching.length,
      catalogueTotal: snapshot.records.length,
      page,
      pageSize,
      hasMore: offset + pageSize < matching.length,
      planets,
    });
  } catch (error) {
    console.error("[api/exoplanet-eu] Internal library could not be read", error);
    return NextResponse.json({ error: "The internal Exoplanet.eu catalogue is not available yet. Run the astronomy library sync." }, { status: 503 });
  }
}
