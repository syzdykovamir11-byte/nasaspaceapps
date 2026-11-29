// Builds data/places/settlements.json: towns and villages of northern Kazakhstan for the offline place search.
// Source: GeoNames (https://www.geonames.org, CC BY 4.0). Run once after downloading and unzipping:
//   https://download.geonames.org/export/dump/KZ.zip                -> <dir>/main/KZ.txt
//   https://download.geonames.org/export/dump/alternatenames/KZ.zip -> <dir>/alt/KZ.txt
//   node scripts/build-settlements.mjs <dir> <download date YYYY-MM-DD>
// Only names and coordinates are kept; no weather or other value comes from this file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [dir, downloaded] = process.argv.slice(2);
if (!dir || !/^\d{4}-\d{2}-\d{2}$/.test(downloaded ?? "")) throw new Error("usage: node scripts/build-settlements.mjs <dir> <YYYY-MM-DD>");
const ROOT = fileURLToPath(new URL("..", import.meta.url));

// GeoNames admin1 codes: 03 Aqmola, 05 Astana (city), 13 Kostanay, 16 North Kazakhstan. Some old records carry a
// wrong admin1 code, so a box around the three northern regions is applied too.
const REGION = { "03": "akmola", "05": "akmola", "13": "kostanay", "16": "north" };
const BOX = { latMin: 49.3, latMax: 55.6, lonMin: 60.0, lonMax: 76.5 };
// Populated places only; sections of a town, historical and abandoned places are left out.
const SKIP = new Set(["PPLX", "PPLH", "PPLQ", "PPLW"]);

const CYR = /[А-Яа-яЁё]/;
const KK_LETTERS = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
const keep = new Map();
for (const line of readFileSync(join(dir, "main", "KZ.txt"), "utf8").split("\n")) {
  const c = line.split("\t");
  if (c[6] !== "P" || SKIP.has(c[7])) continue;
  const region = REGION[c[10]];
  const lat = Number(c[4]);
  const lon = Number(c[5]);
  if (!region || !(lat >= BOX.latMin && lat <= BOX.latMax && lon >= BOX.lonMin && lon <= BOX.lonMax)) continue;
  keep.set(c[0], { id: Number(c[0]), en: c[2], ru: "", kk: "", lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000, region, pop: Number(c[14]) || 0, alt: new Set() });
}

// Russian and Kazakh names from the alternate-names file (preferred names win; historic names are skipped).
for (const line of readFileSync(join(dir, "alt", "KZ.txt"), "utf8").split("\n")) {
  const c = line.split("\t");
  const p = keep.get(c[1]);
  if (!p || c[7] === "1") continue;
  const lang = c[2];
  const name = c[3]?.trim();
  if (!name) continue;
  if ((lang === "ru" || lang === "kk") && CYR.test(name) && (!p[lang] || c[4] === "1")) p[lang] = name;
  if (!lang || lang === "ru" || lang === "kk" || lang === "en") p.alt.add(name);
}

const out = [...keep.values()]
  .map((p) => {
    // Display names by script: Russian = a Cyrillic name without Kazakh-only letters; Kazakh = a name with them.
    const cyr = [...p.alt].filter((a) => CYR.test(a));
    const ru = p.ru || cyr.find((a) => !KK_LETTERS.test(a)) || cyr[0] || p.en;
    const kk = (p.kk && KK_LETTERS.test(p.kk) ? p.kk : "") || cyr.find((a) => KK_LETTERS.test(a)) || p.kk || ru;
    const alt = [...p.alt].filter((a) => a !== p.en && a !== ru && a !== kk);
    return { id: p.id, en: p.en, ru, kk, lat: p.lat, lon: p.lon, region: p.region, ...(alt.length ? { alt } : {}) , pop: p.pop };
  })
  .sort((a, b) => b.pop - a.pop || a.en.localeCompare(b.en));

// Villages often share a name (several Fedorovkas): name the nearest large town and the distance, so the farmer
// can tell them apart. Great-circle distance, rounded to 5 km.
const towns = out.filter((p) => p.pop >= 20000);
const km = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
for (const p of out) {
  if (p.pop >= 20000) continue;
  let best = null;
  for (const t of towns) {
    const d = km(p, t);
    if (!best || d < best.d) best = { t, d };
  }
  if (best) p.near = { en: best.t.en, ru: best.t.ru, kk: best.t.kk, km: Math.max(5, Math.round(best.d / 5) * 5) };
}

writeFileSync(
  join(ROOT, "data", "places", "settlements.json"),
  JSON.stringify({ source: "GeoNames (geonames.org), CC BY 4.0", downloaded, count: out.length, places: out.map(({ pop, ...p }) => p) }),
);
console.log(`${out.length} places written; with a Russian name: ${out.filter((p) => p.ru !== p.en).length}`);
