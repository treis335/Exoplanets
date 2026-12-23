import { NextRequest, NextResponse } from "next/server";
import { numberField, readCatalogue } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_REFERENCES = 20;

export async function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("name") ?? "").trim().slice(0, 100);
  if (!name || !/^[a-zA-Z0-9 ._+\-]+$/.test(name)) {
    return NextResponse.json({ error: "A valid exoplanet name is required." }, { status: 400 });
  }
  try {
    const snapshot = await readCatalogue("nasa-ps");
    const references = snapshot.records
      .filter((row) => row.pl_name?.toLocaleLowerCase() === name.toLocaleLowerCase())
      .sort((a, b) => (numberField(b, "default_flag") ?? 0) - (numberField(a, "default_flag") ?? 0)
        || (b.pl_pubdate ?? "").localeCompare(a.pl_pubdate ?? ""))
      .slice(0, MAX_REFERENCES);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceUrl: snapshot.sourceUrl,
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      planet: name,
      count: references.length,
      references,
    });
  } catch (error) {
    console.error("[api/planet-references] Internal NASA publication library could not be read", error);
    return NextResponse.json({ error: "Publication references are not available until the internal library has been synchronized." }, { status: 503 });
  }
}
