/** Language helpers with no React: plurals, locales, and Russian names for data that is stored in English. */
export type Lang = "en" | "ru";

export const LOCALE: Record<Lang, string> = { en: "en-GB", ru: "ru-RU" };

/**
 * Picks the word form for a count. English: [one, other]. Russian: [one, few, many], e.g. ["день", "дня", "дней"].
 * Uses Intl.PluralRules, so 21 is "one" and 11 is "many" in Russian.
 */
export function plural(lang: Lang, n: number, forms: readonly string[]): string {
  const rule = new Intl.PluralRules(LOCALE[lang]).select(n);
  if (lang === "en") return rule === "one" ? forms[0]! : forms[1]!;
  if (!Number.isInteger(n)) return forms[1]!; // "2,5 дня"
  return rule === "one" ? forms[0]! : rule === "few" ? forms[1]! : forms[2]!;
}

/** Days word: "1 day" / "5 days", "1 день" / "2 дня" / "5 дней". */
export const daysWord = (lang: Lang, n: number) => plural(lang, n, lang === "en" ? ["day", "days"] : ["день", "дня", "дней"]);
/** Years word. */
export const yearsWord = (lang: Lang, n: number) => plural(lang, n, lang === "en" ? ["year", "years"] : ["год", "года", "лет"]);

/** "1 Apr" / "1 апреля" for a UTC date. */
export function dayMonth(lang: Lang, d: Date): string {
  const s = new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: lang === "en" ? "short" : "long", timeZone: "UTC" }).format(d);
  // en-GB writes September as "Sept"; the page uses "Sep".
  return lang === "en" ? s.replace("Sept", "Sep") : s;
}

/** "15 Jul 2026" / "15 июля 2026 г." for an ISO date. */
export function fullDate(lang: Lang, iso: string): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: lang === "en" ? "short" : "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** Short month names, January first: "Jan" / "янв". */
export function monthNames(lang: Lang): string[] {
  const f = new Intl.DateTimeFormat(LOCALE[lang], { month: "short", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2001, i, 15))).replace(".", "").replace("Sept", "Sep"));
}

/** Russian names of the demo places, by id. Labels and regions in the data file stay English. */
export const PLACE_RU: Record<string, { label: string; region: string }> = {
  // Kept as short as the English labels, so the place buttons keep the same size in both languages.
  astana: { label: "Астана", region: "Акмолинская обл." },
  kokshetau: { label: "Кокшетау", region: "Акмолинская обл." },
  kostanay: { label: "Костанай", region: "Костанайская обл." },
  petropavl: { label: "Петропавловск", region: "Северо-Казахст. обл." },
  field: { label: "Ваше поле", region: "" },
};

export function placeLabel(lang: Lang, id: string, fallback: string): string {
  // A found village or "My location" keeps its own name; only an unnamed own field becomes "Your field".
  if (id === "field" && fallback !== "Your field") return fallback;
  return lang === "ru" ? (PLACE_RU[id]?.label ?? fallback) : fallback;
}
export function placeRegion(lang: Lang, id: string, fallback: string): string {
  return lang === "ru" ? (PLACE_RU[id]?.region ?? fallback) : fallback;
}

/** Russian crop names, by crop id. */
export const CROP_RU: Record<string, string> = {
  wheat: "Яровая пшеница",
  barley: "Ячмень",
  oats: "Овёс",
  millet: "Просо",
  flax: "Лён",
  rapeseed: "Рапс / канола",
  sunflower: "Подсолнечник",
  pea: "Горох полевой",
  lentil: "Чечевица",
  chickpea: "Нут",
  fallow: "Пар (без культуры)",
};

export function cropName(lang: Lang, crop: { id: string; name: string }): string {
  return lang === "ru" ? (CROP_RU[crop.id] ?? crop.name) : crop.name;
}

/** Titles of the rotation options, shared by the cards and the AI summary facts so both name options the same way. */
export const OPTION_TITLE: Record<Lang, Record<"current" | "legume" | "water" | "season" | "family", string>> = {
  en: {
    current: "Your current rotation",
    legume: "Add a legume (a pea-type crop)",
    water: "A crop that needs less water",
    season: "A crop that more often has time to grow between frosts",
    family: "Break a run of one crop family",
  },
  ru: {
    current: "Ваш текущий севооборот",
    legume: "Добавить бобовую (горох и похожие)",
    water: "Культура, которой нужно меньше воды",
    season: "Культура, которая чаще успевает вырасти между заморозками",
    family: "Прервать повтор одного семейства культур",
  },
};

/** Russian "years" after "из N": 1 год, 2 года, 5 лет (genitive after "из" is the same as these forms). */
export const yearsRu = (n: number) => plural("ru", n, ["года", "лет", "лет"]);

/** Water comparison words for the rotation cards. */
export const WATER_WORD: Record<Lang, Record<"less" | "about the same" | "more" | "unknown", string>> = {
  en: { less: "less", "about the same": "about the same", more: "more", unknown: "unknown" },
  ru: { less: "меньше", "about the same": "примерно столько же", more: "больше", unknown: "неизвестно" },
};

/**
 * Plain option titles for the screen and the print sheet. OPTION_TITLE above stays as it is, because buildFacts
 * sends it to the AI summary and those facts must not change.
 */
export const OPTION_DISPLAY_TITLE: Record<Lang, Record<keyof (typeof OPTION_TITLE)["en"], string>> = {
  en: {
    current: "As now",
    legume: "Add a legume (pea)",
    water: "Needs less water",
    season: "Fits between frosts more often",
    family: "No related crops in a row",
  },
  ru: {
    current: "Как сейчас",
    legume: "Добавить бобовую (горох)",
    water: "Нужно меньше воды",
    season: "Чаще хватает дней без заморозков",
    family: "Без родственных культур подряд",
  },
};
