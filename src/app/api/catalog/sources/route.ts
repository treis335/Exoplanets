import { NextResponse } from "next/server";
import { CATALOG_SOURCES } from "@/lib/catalog/sources";
import { readCatalogueManifest } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let library: Awaited<ReturnType<typeof readCatalogueManifest>> | null = null;
  try { library = await readCatalogueManifest(); } catch { /* Source registry remains useful before first sync. */ }
  return NextResponse.json({
    sources: CATALOG_SOURCES,
    library,
    availableCount: CATALOG_SOURCES.filter((source) => source.status === "available").length,
    plannedCount: CATALOG_SOURCES.filter((source) => source.status === "planned").length,
  });
}
