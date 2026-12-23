import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export type CatalogueRow = Record<string, string>;
export type CatalogueSnapshot = {
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  retrievedAt: string;
  columns: string[];
  records: CatalogueRow[];
};
export type CatalogueManifest = {
  status: "ready" | "pending";
  generatedAt: string | null;
  totalRecords: number;
  sources: Record<string, {
    sourceId: string;
    sourceName: string;
    sourceUrl: string;
    snapshotFile: string;
    retrievedAt: string | null;
    records: number;
    columns: number;
    sha256?: string;
  }>;
};

const cache = new Map<string, { modifiedAt: number; value: unknown }>();

export async function readLibraryJson<T>(filename: string): Promise<T> {
  const filePath = path.join(process.cwd(), "data", "catalogue", filename);
  const metadata = await stat(filePath);
  const cached = cache.get(filePath);
  if (cached?.modifiedAt === metadata.mtimeMs) return cached.value as T;
  const parsed = JSON.parse(await readFile(filePath, "utf8")) as T;
  cache.set(filePath, { modifiedAt: metadata.mtimeMs, value: parsed });
  return parsed;
}

export async function readCatalogue(source: "nasa" | "nasa-ps" | "exoplanet-eu") {
  const filenames = {
    nasa: "nasa-pscomppars.json",
    "nasa-ps": "nasa-ps.json",
    "exoplanet-eu": "exoplanet-eu.json",
  };
  return readLibraryJson<CatalogueSnapshot>(filenames[source]);
}

export async function readCatalogueManifest() {
  return readLibraryJson<CatalogueManifest>("manifest.json");
}

export function parseCatalogueValue(value: string | undefined): string | number | null {
  if (value === undefined || value.trim() === "") return null;
  const trimmed = value.trim();
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    const number = Number(trimmed);
    if (Number.isFinite(number)) return number;
  }
  return value;
}

export function numberField(row: CatalogueRow, key: string): number | undefined {
  const value = row[key];
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function normalizeNasaRow(row: CatalogueRow) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, parseCatalogueValue(value)]),
  );
}
