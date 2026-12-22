import { NextResponse } from "next/server";
import { CATALOG_SOURCES } from "@/lib/catalog/sources";

export const revalidate = 3600;

export async function GET() {
  return NextResponse.json({
    sources: CATALOG_SOURCES,
    availableCount: CATALOG_SOURCES.filter((source) => source.status === "available").length,
    plannedCount: CATALOG_SOURCES.filter((source) => source.status === "planned").length,
  });
}
