import { NextResponse } from "next/server";
import { readCatalogue, numberField } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await readCatalogue("nasa");
    const yearCounts = new Map<number, number>();
    const methodCounts = new Map<string, number>();
    for (const row of snapshot.records) {
      const year = numberField(row, "disc_year");
      if (year != null && Number.isInteger(year)) yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
      const method = row.discoverymethod?.trim();
      if (method) methodCounts.set(method, (methodCounts.get(method) ?? 0) + 1);
    }
    const years = [...yearCounts].map(([year, count]) => ({ year, count })).sort((a, b) => a.year - b.year);
    const methods = [...methodCounts].map(([method, count]) => ({ method, count }))
      .sort((a, b) => b.count - a.count).slice(0, 12);
    return NextResponse.json({
      source: snapshot.sourceName,
      sourceUrl: snapshot.sourceUrl,
      retrievedAt: snapshot.retrievedAt,
      storage: "internal-library",
      years,
      methods,
      totalByYear: years.reduce((sum, row) => sum + row.count, 0),
    });
  } catch (error) {
    console.error("[api/discovery-insights] Internal NASA library could not be read", error);
    return NextResponse.json({ error: "Discovery statistics are not available until the internal library has been synchronized." }, { status: 503 });
  }
}
