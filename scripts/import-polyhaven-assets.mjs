import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const API = "https://api.polyhaven.com";
const USER_AGENT = "ExoplanetsGame/1.0 (https://github.com/treis335/Exoplanets; licensed 3D asset importer)";
const ROOT = path.join(process.cwd(), "public", "assets", "polyhaven");
const INDEX = path.join(ROOT, "catalog.json");
// Keep individual files comfortably below GitHub's 100 MB hard limit.
const MAX_FILE_BYTES = 90 * 1024 * 1024;
const ASSETS = [
  { id: "rock_07", role: "surface-rock", scale: [0.7, 1.8], instances: 5, note: "Irregular natural rock formation for planetary terrain." },
  { id: "rock_09", role: "surface-rock", scale: [0.6, 1.5], instances: 5, note: "Secondary rock variation for surface scatter." },
  { id: "boulder_01", role: "large-boulder", scale: [1.8, 4.5], instances: 2, note: "Large landmark boulder for planetary exploration." },
  { id: "rock_moss_set_02", role: "surface-rock-set", scale: [0.4, 1.2], instances: 4, note: "Rock cluster for temperate and alien biomes." },
  { id: "root_cluster_01", role: "alien-flora-prop", scale: [0.7, 1.6], instances: 3, biomes: ["temperate", "hot"], note: "Organic root cluster for biome dressing." },
  { id: "fern_02", role: "fern", scale: [0.65, 1.25], instances: 7, biomes: ["temperate", "cold"], note: "Realistic fern clusters for dense planetary undergrowth." },
  { id: "shrub_03", role: "shrub", scale: [0.7, 1.25], instances: 5, biomes: ["temperate", "hot"], note: "Low botanical shrubs for varied ground cover." },
  { id: "tree_stump_01", role: "tree-stump", scale: [0.7, 1.15], instances: 2, biomes: ["temperate", "cold"], note: "Weathered stump landmarks with exposed roots and moss." },
  { id: "dead_tree_trunk_02", role: "fallen-trunk", scale: [0.65, 1.1], instances: 2, biomes: ["temperate", "cold", "hot"], note: "Decayed fallen trunks for natural surface debris." },
  { id: "rock_moss_set_01", role: "surface-rock-set", scale: [0.55, 1.1], instances: 3, biomes: ["temperate", "cold"], note: "Moss-covered stone clusters for weathered terrain." }
  ,{ id: "tree_small_02", role: "canopy-tree", scale: [0.72, 1.02], instances: 7, biomes: ["temperate", "hot"], note: "Broadleaf tree with a detailed trunk and dense natural canopy." }
  ,{ id: "island_tree_02", role: "coastal-tree", scale: [0.38, 0.62], instances: 5, biomes: ["temperate", "hot"], note: "Wind-shaped coastal tree with a twisted trunk and dense foliage." }
];

async function getJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!response.ok) throw new Error(`Poly Haven API ${response.status}: ${url}`);
  return response.json();
}
function collectFiles(value, output = [], trail = []) {
  if (!value || typeof value !== "object") return output;
  if (typeof value.url === "string" && /^https:\/\//.test(value.url)) {
    output.push({ ...value, trail });
    if (value.include) collectFiles(value.include, output, [...trail, "include"]);
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === "include" || key === "url") continue;
    if (child && typeof child === "object") collectFiles(child, output, [...trail, key]);
  }
  return output;
}
function chooseGltf(files) {
  const candidates = collectFiles(files).filter((file) => /\\.(glb|gltf)(?:$|\\?)/i.test(file.url));
  const viable = candidates.map((model) => {
    let variant = files;
    for (const key of model.trail) variant = variant?.[key];
    const dependencies = collectVariantFiles(files, variant ?? model);
    const sizes = dependencies.map((file) => Number(file.size)).filter(Number.isFinite);
    const tooLarge = dependencies.find((file) => Number(file.size) > MAX_FILE_BYTES);
    return {
      model,
      tooLarge,
      totalBytes: sizes.reduce((sum, size) => sum + size, 0)
    };
  }).filter((candidate) => !candidate.tooLarge);

  // Prefer a complete variant that fits GitHub's per-file limit, choosing
  // the smallest download when Poly Haven exposes multiple resolutions.
  viable.sort((a, b) => a.totalBytes - b.totalBytes);
  if (viable.length) return viable[0].model;

  const largest = candidates.flatMap((model) => {
    let variant = files;
    for (const key of model.trail) variant = variant?.[key];
    return collectVariantFiles(files, variant ?? model);
  }).find((file) => Number(file.size) > MAX_FILE_BYTES);

  if (largest) {
    throw new Error(`No GLB/glTF variant fits the ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB per-file limit; oversized file: ${path.posix.basename(new URL(largest.url).pathname)} (${Math.round(Number(largest.size) / 1024 / 1024)} MB).`);
  }
  return candidates[0];
}
function collectVariantFiles(root, selected, output = new Map()) {
  const all = collectFiles(selected);
  for (const file of all) {
    const pathname = new URL(file.url).pathname;
    const filename = path.posix.basename(decodeURIComponent(pathname));
    if (filename) output.set(filename, file);
  }
  if (selected.include) collectVariantFiles(root, selected.include, output);
  return [...output.values()];
}
async function downloadFile(file, folder) {
  const pathname = new URL(file.url).pathname;
  const filename = path.posix.basename(decodeURIComponent(pathname));
  if (!filename || filename.includes("..")) throw new Error("Invalid Poly Haven filename.");
  const response = await fetch(file.url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${file.url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_FILE_BYTES) throw new Error(`Refusing oversized asset file: ${filename}`);
  if (file.size && bytes.length !== file.size) throw new Error(`Size mismatch for ${filename}`);
  if (file.md5) {
    const md5 = createHash("md5").update(bytes).digest("hex");
    if (md5.toLowerCase() !== file.md5.toLowerCase()) throw new Error(`Checksum mismatch for ${filename}`);
  }
  await writeFile(path.join(folder, filename), bytes);
  return { filename, bytes: bytes.length, md5: file.md5 ?? null };
}

await mkdir(ROOT, { recursive: true });
let catalog = [];
try { catalog = JSON.parse(await readFile(INDEX, "utf8")); } catch {}
for (const item of ASSETS) {
  console.log(`Checking ${item.id}...`);
  const [info, files] = await Promise.all([
    getJson(`${API}/info/${item.id}`),
    getJson(`${API}/files/${item.id}`)
  ]);
  if (info.type !== 2) throw new Error(`${item.id} is not a Poly Haven model.`);
  const model = chooseGltf(files);
  if (!model) throw new Error(`No GLB/glTF variant found for ${item.id}.`);
  const variant = model.trail;
  let node = files;
  for (const key of variant) node = node?.[key];
  const variantFiles = collectVariantFiles(files, node ?? model);
  const folder = path.join(ROOT, item.id);
  await mkdir(folder, { recursive: true });
  const downloaded = [];
  for (const file of variantFiles) downloaded.push(await downloadFile(file, folder));
  const entry = {
    id: item.id,
    name: info.name,
    role: item.role,
    note: item.note,
    model: `/assets/polyhaven/${item.id}/${path.posix.basename(new URL(model.url).pathname)}`,
    scale: item.scale,
    instances: item.instances ?? 1,
    biomes: item.biomes ?? ["temperate", "cold", "hot"],
    source: `https://polyhaven.com/a/${item.id}`,
    sourceName: "Poly Haven",
    authors: Object.keys(info.authors ?? {}),
    license: "CC0 1.0",
    files: downloaded
  };
  catalog = catalog.filter((existing) => existing.id !== item.id);
  catalog.push(entry);
  console.log(`Imported ${info.name}: ${downloaded.length} file(s)`);
}
await writeFile(INDEX, JSON.stringify(catalog, null, 2) + "\n");
console.log(`Asset catalogue updated: ${INDEX}`);
