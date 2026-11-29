/** Offline town and village search over the GeoNames list in public/data/settlements.json. Names and coordinates only. */
export interface Settlement {
  id: number;
  en: string;
  ru: string;
  kk: string;
  lat: number;
  lon: number;
  region: "akmola" | "kostanay" | "north";
  alt?: string[];
  /** Nearest large town and the distance in km (rounded to 5), to tell villages with the same name apart. */
  near?: { en: string; ru: string; kk: string; km: number };
}

export interface SettlementFile {
  source: string;
  downloaded: string;
  count: number;
  places: Settlement[];
}

let cache: Promise<SettlementFile> | null = null;

/** Loads the list once per visit (about 400 kB), only when the farmer starts typing. */
export function loadSettlements(): Promise<SettlementFile> {
  cache ??= fetch("data/settlements.json").then((r) => {
    if (!r.ok) throw new Error(`Could not load the list of villages (HTTP ${r.status}).`);
    return r.json() as Promise<SettlementFile>;
  });
  cache.catch(() => {
    cache = null; // allow a retry
  });
  return cache;
}

/** Lower case, ё → е, apostrophes and accents dropped, so "Сарыколь", "Sarykol'" and "сарыкол" all match. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`ʼ"«»().-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Best matches first: name starts with the query, then a word starts with it, then it is contained. The list is sorted by population. */
export function searchSettlements(places: Settlement[], query: string, limit = 8): Settlement[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const scored: { p: Settlement; s: number; i: number }[] = [];
  places.forEach((p, i) => {
    const names = [p.ru, p.kk, p.en, ...(p.alt ?? [])].map(norm);
    let s = 0;
    for (const n of names) {
      if (n === q) s = Math.max(s, 4);
      else if (n.startsWith(q)) s = Math.max(s, 3);
      else if (n.split(" ").some((w) => w.startsWith(q))) s = Math.max(s, 2);
      else if (n.includes(q)) s = Math.max(s, 1);
    }
    if (s) scored.push({ p, s, i });
  });
  return scored.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit).map((x) => x.p);
}
