import { createHash } from "node:crypto";
import { mkdir, writeFile, rm, rename } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";

const OUTPUT_DIR = path.join(process.cwd(), "data", "catalogue");
const USER_AGENT = "Exoplanets-Internal-Library/1.1 (scientific research catalogue)";
const NASA_ENDPOINTS = ["https://exoplanetarchive.ipac.caltech.edu/TAP/sync", "https://exoplanetarchive.nexsci.services/TAP/sync"];
const EU_CSV_ENDPOINTS = ["https://exoplanet.eu/catalog/csv/", "https://www.exoplanet.eu/catalog/csv/"];
const EU_TAP_ENDPOINT = "https://voparis-tap-planeto.obspm.fr/tap/sync";

const NASA_COLUMNS = {
  PSCompPars: [
    "pl_name", "hostname", "pl_controv_flag", "disc_year", "discoverymethod", "disc_facility",
    "disc_telescope", "disc_instrument", "disc_locale", "pl_orbper", "pl_rade", "pl_bmasse", "pl_rvamp", "pl_tranflag", "pl_rvflag", "pl_bmassprov",
    "pl_orbsmax", "pl_eqt", "sy_dist", "sy_snum", "sy_pnum", "st_spectype", "ra", "dec",
    "sy_pmra", "sy_pmdec", "sy_plx", "pl_insol", "pl_dens", "pl_orbeccen", "pl_bmassj",
    "pl_radj", "pl_refname", "disc_ttv_flag", "st_teff", "st_rad", "st_mass", "st_age", "st_met", "st_lum", "pl_tranmid", "pl_trandur", "pl_trandep",
    "pl_ratror", "pl_imppar", "pl_ratdor", "pl_orbincl", "pl_orbtper", "pl_orblper"
  ],
  Publications: [
    "pl_name", "hostname", "default_flag", "pl_refname", "pl_pubdate",
    "disc_refname", "disc_pubdate", "discoverymethod", "disc_year",
    "disc_facility", "disc_telescope", "disc_instrument", "pl_orbper",
    "pl_rade", "pl_bmasse", "pl_orbsmax"
  ]
};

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
    } else cell += char;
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
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
  const text = await response.text();
  if (!text || text.length < 100) throw new Error("The data provider returned an empty or unexpectedly small file.");
  return text;
}

async function fetchNasaTable(label, columns, where, orderBy) {
  const query = `select ${columns.join(",")} from ${label === "PSCompPars" ? "pscomppars" : "ps"} where ${where} order by ${orderBy}`;
  const failures = [];
  for (const endpoint of NASA_ENDPOINTS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("query", query);
      url.searchParams.set("format", "csv");
      const snapshot = csvToSnapshot(await fetchText(url.toString()), `NASA ${label}`);
      if (!snapshot.columns.includes("pl_name")) throw new Error("NASA response does not contain pl_name.");
      return { ...snapshot, sourceUrl: "https://exoplanetarchive.ipac.caltech.edu/", retrievedAt: new Date().toISOString() };
    } catch (error) {
      failures.push(`${endpoint}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`NASA ${label} download failed. ${failures.join(" | ")}`);
}

async function fetchExoplanetEu() {
  let csv;
  const failures = [];
  for (const url of EU_CSV_ENDPOINTS) {
    try { csv = await fetchText(url); break; }
    catch (error) { failures.push(`${url}: ${error instanceof Error ? error.message : String(error)}`); }
  }
  if (!csv) {
    const url = new URL(EU_TAP_ENDPOINT);
    url.searchParams.set("REQUEST", "doQuery");
    url.searchParams.set("LANG", "ADQL");
    url.searchParams.set("FORMAT", "csv");
    url.searchParams.set("QUERY", "SELECT * FROM exoplanet.epn_core");
    try { csv = await fetchText(url.toString()); }
    catch (error) { throw new Error(`Exoplanet.eu CSV and TAP failed. CSV: ${failures.join(" | ")}. TAP: ${error instanceof Error ? error.message : String(error)}`); }
  }
  const snapshot = csvToSnapshot(csv, "Exoplanet.eu");
  if (!snapshot.columns.includes("name") && !snapshot.columns.includes("target_name")) {
    throw new Error("Exoplanet.eu response does not contain a recognized planet-name column.");
  }
  return { ...snapshot, sourceUrl: "https://exoplanet.eu/catalog/", retrievedAt: new Date().toISOString() };
}

async function writeSnapshot(filename, snapshot) {
  const content = JSON.stringify(snapshot);
  const compressed = gzipSync(Buffer.from(content), { level: 6 });
  const temporaryFile = `${filename}.gz.tmp`;
  await writeFile(path.join(OUTPUT_DIR, temporaryFile), compressed);
  return { temporaryFile, sha256: createHash("sha256").update(content).digest("hex"), records: snapshot.records.length, columns: snapshot.columns.length };
}

await mkdir(OUTPUT_DIR, { recursive: true });
const manifest = { status: "pending", generatedAt: null, totalRecords: 0, sources: {} };
console.log("1/3 Downloading NASA PSCompPars (curated scientific fields)...");
const nasa = await fetchNasaTable(
  "PSCompPars", NASA_COLUMNS.PSCompPars, "pl_controv_flag = 0", "disc_year desc, pl_name asc"
);
const nasaResult = await writeSnapshot("nasa-pscomppars.json", {
  sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
  sourceUrl: nasa.sourceUrl, retrievedAt: nasa.retrievedAt, columns: nasa.columns, records: nasa.records
});
manifest.sources.nasa = {
  sourceId: "nasa-exoplanet-archive", sourceName: "NASA Exoplanet Archive · PSCompPars",
  sourceUrl: nasa.sourceUrl, snapshotFile: "nasa-pscomppars.json.gz", retrievedAt: nasa.retrievedAt,
  ...nasaResult
};
console.log(`NASA PSCompPars: ${nasaResult.records} records, ${nasaResult.columns} fields.`);

console.log("2/3 Downloading NASA Planetary Systems publication references...");
const nasaPs = await fetchNasaTable(
  "Publications", NASA_COLUMNS.Publications, "pl_controv_flag = 0",
  "pl_name asc, default_flag desc, pl_pubdate desc"
);
const psResult = await writeSnapshot("nasa-ps.json", {
  sourceId: "nasa-exoplanet-archive-ps", sourceName: "NASA Exoplanet Archive · Planetary Systems",
  sourceUrl: nasaPs.sourceUrl, retrievedAt: nasaPs.retrievedAt, columns: nasaPs.columns, records: nasaPs.records
});
manifest.sources.nasaPublications = {
  sourceId: "nasa-exoplanet-archive-ps", sourceName: "NASA Exoplanet Archive · Planetary Systems",
  sourceUrl: nasaPs.sourceUrl, snapshotFile: "nasa-ps.json.gz", retrievedAt: nasaPs.retrievedAt,
  ...psResult
};
console.log(`NASA publication records: ${psResult.records} records, ${psResult.columns} fields.`);

console.log("3/3 Downloading the complete Exoplanet.eu CSV catalogue...");
const exoplanetEu = await fetchExoplanetEu();
const euResult = await writeSnapshot("exoplanet-eu.json", {
  sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
  sourceUrl: exoplanetEu.sourceUrl, retrievedAt: exoplanetEu.retrievedAt,
  columns: exoplanetEu.columns, records: exoplanetEu.records
});
manifest.sources.exoplanetEu = {
  sourceId: "exoplanet-eu", sourceName: "The Extrasolar Planets Encyclopaedia",
  sourceUrl: "https://exoplanet.eu/catalog/", snapshotFile: "exoplanet-eu.json.gz",
  retrievedAt: exoplanetEu.retrievedAt, ...euResult
};
console.log(`Exoplanet.eu: ${euResult.records} records, ${euResult.columns} original fields.`);

for (const result of [nasaResult, psResult, euResult]) {
  const finalName = result.temporaryFile.slice(0, -4);
  await rename(path.join(OUTPUT_DIR, result.temporaryFile), path.join(OUTPUT_DIR, finalName));
}

manifest.status = "ready";
manifest.generatedAt = new Date().toISOString();
manifest.totalRecords = nasaResult.records + psResult.records + euResult.records;
await writeFile(path.join(OUTPUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ generatedAt: manifest.generatedAt, totalRecords: manifest.totalRecords, sources: manifest.sources }, null, 2));
