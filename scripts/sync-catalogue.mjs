import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUTPUT_DIR = path.join(process.cwd(), "data", "catalogue");
const USER_AGENT = "Exoplanets-Internal-Library/1.0 (scientific research catalogue)";
const NASA_ENDPOINTS = [
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
  "https://exoplanetarchive.nexsci.services/TAP/sync",
];
const EU_CSV_ENDPOINTS = [
  "https://exoplanet.eu/catalog/csv/",
  "https://www.exoplanet.eu/catalog/csv/",
];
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
  const records = rows
    .filter((row) => row.some((value) => value.trim() !== ""))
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

async function fetchFirstWorking(urls, label) {
  const failures = [];
  for (const url of urls) {
    try { return { text: await fetchText(url), url }; }
    catch (error) { failures.push(`${url}: ${error instanceof Error ? error.message : String(error)}`); }
  }
  throw new Error(`${label} download failed. ${failures.join(" | ")}`);
}

async function fetchNasa() {
  const query = "select * from pscomppars where pl_controv_flag = 0 order by disc_year desc, pl_name asc";
  const failures = [];
  for (const endpoint of NASA_ENDPOINTS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("query", query);
      url.searchParams.set("format", "csv");
      const snapshot = csvToSnapshot(await fetchText(url.toString()), "NASA PSCompPars");
      if (!snapshot.columns.includes("pl_name")) throw new Error("NASA response does not contain pl_name.");
      return { ...snapshot, sourceUrl: "https://exoplanetarchive.ipac.caltech.edu/", retrievedAt: new Date().toISOString() };
    } catch (error) {
      failures.push(`${endpoint}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`NASA Exoplanet Archive download failed. ${failures.join(" | ")}`);
}

async function fetchExoplanetEu() {
  let csv;
  try {
    csv = (await fetchFirstWorking(EU_CSV_ENDPOINTS, "Exoplanet.eu CSV")).text;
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
console.log("Downloading official NASA and Exoplanet.eu catalogues...");
const [nasa, exoplanetEu] = await Promise.all([fetchNasa(), fetchExoplanetEu()]);
const generatedAt = new Date().toISOString();

const [nasaHash, euHash] = await Promise.all([
  writeSnapshot("nasa-pscomppars.json", {
    sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
    sourceUrl: nasa.sourceUrl, retrievedAt: nasa.retrievedAt, columns: nasa.columns, records: nasa.records,
  }),
  writeSnapshot("exoplanet-eu.json", {
    sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
    sourceUrl: exoplanetEu.sourceUrl, retrievedAt: exoplanetEu.retrievedAt, columns: exoplanetEu.columns, records: exoplanetEu.records,
  }),
]);

const manifest = {
  status: "ready",
  generatedAt,
  totalRecords: nasa.records.length + exoplanetEu.records.length,
  sources: {
    nasa: {
      sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
      sourceUrl: nasa.sourceUrl, snapshotFile: "nasa-pscomppars.json",
      retrievedAt: nasa.retrievedAt, records: nasa.records.length, columns: nasa.columns.length, sha256: nasaHash,
    },
    exoplanetEu: {
      sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
      sourceUrl: "https://exoplanet.eu/catalog/", snapshotFile: "exoplanet-eu.json",
      retrievedAt: exoplanetEu.retrievedAt, records: exoplanetEu.records.length, columns: exoplanetEu.columns.length, sha256: euHash,
    },
  },
};
await writeFile(path.join(OUTPUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ generatedAt, totalRecords: manifest.totalRecords, sources: manifest.sources }, null, 2));
