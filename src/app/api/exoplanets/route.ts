import { NextRequest, NextResponse } from "next/server";
import { normalizeNasaRow, readCatalogue } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export async function GET(request: NextRequest) {
  try {
    const page = boundedInteger(request.nextUrl.searchParams.get("page"), 1, 1, 1000);
    const pageSize = boundedInteger(request.nextUrl.searchParams.get("pageSize"), 100, 12, 1000);
    const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80).toLocaleLowerCase();
    const snapshot = await readCatalogue("nasa");
    if (!Array.isArray(snapshot.records) || snapshot.records.length === 0) {
      return NextResponse.json({ error: "The internal NASA catalogue is empty. The astronomy library sync has not completed successfully." }, { status: 503 });
    }
    const matching = snapshot.records.filter((row) => {
      if (row.pl_controv_flag && row.pl_controv_flag !== "0") return false;
      if (!query) return true;
      return [row.pl_name, row.hostname, row.discoverymethod, row.disc_facility]
        .some((value) => value?.toLocaleLowerCase().includes(query));
    });
    const offset = (page - 1) * pageSize;
    const planets = matching.slice(offset, offset + pageSize).map(normalizeNasaRow);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceId: snapshot.sourceId,
      sourceUrl: snapshot.sourceUrl,
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      total: matching.length,
      page,
      pageSize,
      count: planets.length,
      hasMore: offset + pageSize < matching.length,
      planets,
    });
  } catch (error) {
    console.error("[api/exoplanets] Internal NASA library could not be read", error);
    return NextResponse.json({ error: "The internal NASA catalogue is not available yet. Run the astronomy library sync." }, { status: 503 });
  }
}
