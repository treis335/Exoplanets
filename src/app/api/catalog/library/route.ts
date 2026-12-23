import { NextResponse } from "next/server";
import { readCatalogueManifest } from "@/lib/catalog/local-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      ...(await readCatalogueManifest()),
      storage: "repository-snapshot",
      refresh: "weekly",
    });
  } catch (error) {
    console.error("[api/catalog/library] Manifest could not be read", error);
    return NextResponse.json({ status: "unavailable", error: "Astronomy library manifest is missing." }, { status: 503 });
  }
}
