import { NextRequest, NextResponse } from "next/server";
import { numberField, normalizeNasaRow, readCatalogue } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const hostname = (request.nextUrl.searchParams.get("host") ?? "").trim().slice(0, 120);
  if (!hostname || !/^[a-zA-Z0-9 ._+\-]+$/.test(hostname)) {
    return NextResponse.json({ error: "A valid host-star name is required." }, { status: 400 });
  }
  try {
    const snapshot = await readCatalogue("nasa");
    const planets = snapshot.records
      .filter((row) => row.hostname?.toLocaleLowerCase() === hostname.toLocaleLowerCase())
      .filter((row) => !row.pl_controv_flag || row.pl_controv_flag === "0")
      .sort((a, b) => (numberField(a, "pl_orbsmax") ?? Number.POSITIVE_INFINITY) - (numberField(b, "pl_orbsmax") ?? Number.POSITIVE_INFINITY))
      .map(normalizeNasaRow);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceUrl: snapshot.sourceUrl,
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      hostname,
      count: planets.length,
      planets,
    });
  } catch (error) {
    console.error("[api/system] Internal library could not be read", error);
    return NextResponse.json({ error: "The internal astronomy library is not available yet." }, { status: 503 });
  }
}
