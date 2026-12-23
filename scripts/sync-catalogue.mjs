import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUTPUT_DIR = path.join(process.cwd(), "data", "catalogue");
const USER_AGENT = "Exoplanets-Internal-Library/1.0 (scientific research catalogue)";
const NASA_ENDPOINTS = [
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
  "https://exoplanetarchive.nexsci.services/TAP/sync",
];
const EU_CSV_ENDPOINTS = ["https://exoplanet.eu/catalog/csv/", "https://www.exoplanet.eu/catalog/csv/"];
const EU_TAP_ENDPOINT = "https://voparis-tap-planeto.obspm.fr/tap/sync";

function parseCsv(input) {
  const rows = [];
  let row = [];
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
  if (quoted) throw new Error("CSV ended inside a quoted field.");
  return rows;
}

function csvToSnapshot(csv, source) {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  const columns = (rows.shift() ?? []).map((column) => column.trim());
  if (!columns.length) throw new Error(`${source}: CSV has no header.`);
  const records = rows.filter((row) => row.some((value) => value.trim() !== ""))
    .map((row) => Object.fromEntries(columns.map((column, index) => [column, row[index] ?? ""])));
  return { columns, records };
}

async function fetchText(url, timeoutMs = 120000) {
  const response = await fetch(url, {
    headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
  const text = await response.text();
  if (!text || text.length < 100) throw new Error("The data provider returned an empty or unexpectedly small file.");
  return text;
}

async function fetchNasaTable(table, queryLabel) {
  const query = queryLabel === "PSCompPars"
    ? "select * from pscomppars where pl_controv_flag = 0 order by disc_year desc, pl_name asc"
    : "select * from ps where pl_controv_flag = 0 order by pl_name asc, default_flag desc, pl_pubdate desc";
  const failures = [];
  for (const endpoint of NASA_ENDPOINTS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("query", query);
      url.searchParams.set("format", "csv");
      const snapshot = csvToSnapshot(await fetchText(url.toString()), `NASA ${queryLabel}`);
      if (!snapshot.columns.includes("pl_name")) throw new Error("NASA response does not contain pl_name.");
      return { ...snapshot, sourceUrl: "https://exoplanetarchive.ipac.caltech.edu/", retrievedAt: new Date().toISOString() };
    } catch (error) {
      failures.push(`${endpoint}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`NASA ${queryLabel} download failed. ${failures.join(" | ")}`);
}

async function fetchExoplanetEu() {
  let csv;
  try {
    let lastError;
    for (const url of EU_CSV_ENDPOINTS) {
      try { csv = await fetchText(url); break; }
      catch (error) { lastError = error; }
    }
    if (!csv) throw lastError ?? new Error("No CSV endpoint responded.");
  } catch (csvError) {
    const url = new URL(EU_TAP_ENDPOINT);
    url.searchParams.set("REQUEST", "doQuery");
    url.searchParams.set("LANG", "ADQL");
    url.searchParams.set("FORMAT", "csv");
    url.searchParams.set("QUERY", "SELECT * FROM exoplanet.epn_core");
    try { csv = await fetchText(url.toString()); }
    catch (tapError) {
      throw new Error(`Exoplanet.eu CSV and TAP failed. CSV: ${csvError instanceof Error ? csvError.message : csvError}. TAP: ${tapError instanceof Error ? tapError.message : tapError}`);
    }
  }
  const snapshot = csvToSnapshot(csv, "Exoplanet.eu");
  if (!snapshot.columns.includes("name") && !snapshot.columns.includes("target_name")) {
    throw new Error("Exoplanet.eu response does not contain a recognized planet-name column.");
  }
  return { ...snapshot, sourceUrl: "https://exoplanet.eu/catalog/", retrievedAt: new Date().toISOString() };
}

async function writeSnapshot(filename, snapshot) {
  const content = JSON.stringify(snapshot);
  await writeFile(path.join(OUTPUT_DIR, filename), content + "\n");
  return createHash("sha256").update(content).digest("hex");
}

await mkdir(OUTPUT_DIR, { recursive: true });
console.log("Downloading NASA PSCompPars, NASA publication records and Exoplanet.eu...");
const [nasa, nasaPs, exoplanetEu] = await Promise.all([
  fetchNasaTable("pscomppars", "PSCompPars"),
  fetchNasaTable("ps", "Planetary Systems / publications"),
  fetchExoplanetEu(),
]);
const generatedAt = new Date().toISOString();

const [nasaHash, psHash, euHash] = await Promise.all([
  writeSnapshot("nasa-pscomppars.json", {
    sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
    sourceUrl: nasa.sourceUrl, retrievedAt: nasa.retrievedAt, columns: nasa.columns, records: nasa.records,
  }),
  writeSnapshot("nasa-ps.json", {
    sourceId: "nasa-exoplanet-archive-ps", sourceName: "NASA Exoplanet Archive · Planetary Systems",
    sourceUrl: nasaPs.sourceUrl, retrievedAt: nasaPs.retrievedAt, columns: nasaPs.columns, records: nasaPs.records,
  }),
  writeSnapshot("exoplanet-eu.json", {
    sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
    sourceUrl: exoplanetEu.sourceUrl, retrievedAt: exoplanetEu.retrievedAt, columns: exoplanetEu.columns, records: exoplanetEu.records,
  }),
]);

const manifest = {
  status: "ready",
  generatedAt,
  totalRecords: nasa.records.length + nasaPs.records.length + exoplanetEu.records.length,
  sources: {
    nasa: {
      sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
      sourceUrl: nasa.sourceUrl, snapshotFile: "nasa-pscomppars.json", retrievedAt: nasa.retrievedAt,
      records: nasa.records.length, columns: nasa.columns.length, sha256: nasaHash,
    },
    nasaPublications: {
      sourceId: "nasa-exoplanet-archive-ps", sourceName: "NASA Exoplanet Archive · Planetary Systems",
      sourceUrl: nasaPs.sourceUrl, snapshotFile: "nasa-ps.json", retrievedAt: nasaPs.retrievedAt,
      records: nasaPs.records.length, columns: nasaPs.columns.length, sha256: psHash,
    },
    exoplanetEu: {
      sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
      sourceUrl: "https://exoplanet.eu/catalog/", snapshotFile: "exoplanet-eu.json", retrievedAt: exoplanetEu.retrievedAt,
      records: exoplanetEu.records.length, columns: exoplanetEu.columns.length, sha256: euHash,
    },
  },
};
await writeFile(path.join(OUTPUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ generatedAt, totalRecords: manifest.totalRecords, sources: manifest.sources }, null, 2));
