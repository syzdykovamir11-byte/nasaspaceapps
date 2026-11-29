/**
 * Plain-language summary of the rotation comparison, written by Gemini.
 *
 * Grounding rule: Gemini only rewrites facts the app has already computed and shows on the cards.
 * The facts go in as JSON; the answer is rejected if it contains any number that is not in that JSON,
 * a web link, or a source that is not in the facts' source list. The cards stay the source of truth.
 */
import { SOURCES, type SourceTag } from "@/lib/crops/crops";
import type { Priority, RotationOption } from "@/lib/crops/rotation";
import { cropName, OPTION_TITLE, WATER_WORD, yearsRu, type Lang } from "@/lib/i18n/format";
import { erodedArableShare, KZ_DEGRADED_SHARE_2019, LAND_SOURCES, PLACE_REGION, REGION_LAND } from "@/lib/land/kz";

export interface OptionFacts {
  title: string;
  cropsByYear: string[];
  change: string | null;
  yearsEveryCropFitsBetweenFrosts: string;
  /** For an alternative: the new crop's and the replaced crop's own frost-free fit. */
  changedCropFit: string | null;
  faoWaterNeedVsCurrent: string | null;
  faoWaterNeedRanges: string[];
  includesNitrogenFixingLegume: boolean;
  unknowns: string[];
}

export interface SummaryFacts {
  /** Language the summary is written in. The facts' own labels are already in this language. */
  language: Lang;
  place: string;
  weatherPeriod: string;
  farmerPriority: string;
  options: OptionFacts[];
  sources: { tag: string; title: string }[];
  limits: string[];
  /** Official region-wide land condition (thousand ha, as of 1 Nov 2022) for demo places; absent for a drawn field. */
  landCondition?: {
    region: string;
    asOf: string;
    erodedArableLandThousandHa: number;
    erodedArableShareOfArablePercent: number | null;
    slightlyErodedArableThousandHa: number;
    mediumAndStronglyErodedArableThousandHa: number;
    erodedFarmlandThousandHa: number;
    kazakhstanDegradedLandPercent2019: number;
  };
}

/** Land-condition facts for a demo place's region, or undefined. Same figures as the Season tab's land block. */
export function landFacts(placeId: string, lang: Lang): SummaryFacts["landCondition"] {
  const id = PLACE_REGION[placeId];
  if (!id) return undefined;
  const r = REGION_LAND[id];
  return {
    region: lang === "ru" ? r.nameRu : lang === "kk" ? r.nameKk : r.name,
    asOf: "2022-11-01",
    erodedArableLandThousandHa: r.erodedArable,
    erodedArableShareOfArablePercent: erodedArableShare(r),
    slightlyErodedArableThousandHa: r.erodedArableSlight,
    mediumAndStronglyErodedArableThousandHa: r.erodedArableStrong,
    erodedFarmlandThousandHa: r.erodedAgri,
    kazakhstanDegradedLandPercent2019: KZ_DEGRADED_SHARE_2019,
  };
}

/** Same option titles as on the cards. */
const TITLE = OPTION_TITLE;

/** Priority values stay English in both languages: the system prompt compares against these exact words. */
const PRIORITY: Record<Priority, string> = { soil: "Improve soil", water: "Save water" };

const W = {
  en: {
    change: (i: number, to: string, from: string) => `Year ${i}: ${from} → ${to}`,
    fits: (atMost: boolean, n: number, total: number, by: string) => `${atMost ? "at most " : ""}${n} of ${total} years, limited by ${by}`,
    nOf: (n: number, total: number) => `${n} of ${total} years`,
    unknown: "unknown",
    noPeriod: (n: string) => `No FAO growing period for ${n}`,
    noWater: (n: string) => `No FAO water value for ${n}`,
    mm: "mm",
  },
  ru: {
    change: (i: number, to: string, from: string) => `Год ${i}: ${from} → ${to}`,
    fits: (atMost: boolean, n: number, total: number, by: string) => `${atMost ? "не более " : ""}${n} из ${total} ${yearsRu(total)}, ограничивает: ${by}`,
    nOf: (n: number, total: number) => `${n} из ${total} ${yearsRu(total)}`,
    unknown: "неизвестно",
    noPeriod: (n: string) => `Нет периода вегетации FAO для: ${n}`,
    noWater: (n: string) => `Нет значения FAO по воде для: ${n}`,
    mm: "мм",
  },
  kk: {
    change: (i: number, to: string, from: string) => `${i}-жыл: ${from} → ${to}`,
    fits: (atMost: boolean, n: number, total: number, by: string) => `${total} жылдың ${atMost ? "ең көбі " : ""}${n} жылында, шектейтін: ${by}`,
    nOf: (n: number, total: number) => `${total} жылдың ${n} жылында`,
    unknown: "белгісіз",
    noPeriod: (n: string) => `FAO өсу кезеңі жоқ: ${n}`,
    noWater: (n: string) => `FAO су мәні жоқ: ${n}`,
    mm: "мм",
  },
};

/** Builds the facts from the same option objects the cards render. */
export function buildFacts(
  options: RotationOption[],
  period: string,
  place: string,
  priority: Priority,
  lang: Lang = "en",
  placeId = "",
): SummaryFacts {
  const w = W[lang];
  const cn = (c: { id: string; name: string }) => cropName(lang, c);
  return {
    language: lang,
    place,
    weatherPeriod: period,
    farmerPriority: PRIORITY[priority],
    options: options.map((o) => {
      const ev = o.evaluation;
      const known = ev.fits.filter((f) => f.fitsYears !== null);
      const worst = known.length ? known.reduce((a, b) => (b.fitsYears! < a.fitsYears! ? b : a)) : null;
      const unknownFit = [...new Set(ev.fits.filter((f) => f.fitsYears === null && f.crop.group !== "fallow").map((f) => cn(f.crop)))];
      // Water ranges only for the swapped pair, so the summary does not repeat crops that stay the same.
      const crops = o.change ? [o.change.to.crop, o.change.from.crop].filter((c) => c.waterMm) : [];
      return {
        title: TITLE[lang][o.kind],
        cropsByYear: ev.crops.map(cn),
        change: o.change ? w.change(o.change.index + 1, cn(o.change.to.crop), cn(o.change.from.crop)) : null,
        yearsEveryCropFitsBetweenFrosts: worst ? w.fits(unknownFit.length > 0, worst.fitsYears!, worst.totalYears, cn(worst.crop)) : w.unknown,
        changedCropFit: o.change
          ? [o.change.to, o.change.from]
              .map((f) => `${cn(f.crop)} ${f.fitsYears === null ? w.unknown : w.nOf(f.fitsYears, f.totalYears)}`)
              .join(", ")
          : null,
        faoWaterNeedVsCurrent: o.kind === "current" ? null : WATER_WORD[lang][o.water],
        faoWaterNeedRanges: crops.map((c) => `${cn(c)} ${c.waterMm![0]}-${c.waterMm![1]} ${w.mm}`),
        includesNitrogenFixingLegume: ev.legumes.length > 0,
        unknowns: [
          ...unknownFit.map(w.noPeriod),
          ...[...new Set(ev.waterMissing.map(cn))].map(w.noWater),
        ],
      };
    }),
    ...buildFixedParts(lang),
    ...(landFacts(placeId, lang) ? { landCondition: landFacts(placeId, lang) } : {}),
  };
}

/** The only sources the summary may cite, and the stated limits. The server always uses these, not the client's. */
export function buildFixedParts(lang: Lang = "en"): Pick<SummaryFacts, "sources" | "limits"> {
  return {
    // Source tags stay the same in both languages; the checker matches them exactly.
    sources: [
      { tag: "NASA POWER", title: "NASA POWER daily minimum air temperature at 2 m (frost years)" },
      ...(["C1", "C3"] as SourceTag[]).map((t) => ({ tag: t, title: SOURCES[t].title })),
      { tag: "L1", title: LAND_SOURCES.L1.title },
      { tag: "L2", title: LAND_SOURCES.L2.title },
    ],
    limits:
      lang === "kk"
        ? [
            "Ауа райы деректері сіздің бір алқабыңызды емес, үлкен аумақты сипаттайды.",
            "Су қажеттілігі — суармалы алқаптарға арналған шамамен алынған әлемдік анықтамалық мәндер, жергілікті сандар емес.",
            "Топырақ түрі, зиянкестер, бағалар және өнімділік туралы деректер жоқ.",
          ]
        : lang === "ru"
        ? [
            "Погодные данные описывают большую территорию, а не одно ваше поле.",
            "Потребность в воде — грубые мировые справочные значения для поливаемых полей, а не местные цифры.",
            "Нет данных о типе почвы, вредителях, ценах и урожайности.",
          ]
        : [
            "The weather data covers a wide area, not your one field.",
            "Water needs are rough world guide values for watered fields, not local numbers.",
            "No data on soil type, pests, prices or yields.",
          ],
  };
}

/** Extra system-prompt rules for a Russian answer. The English rules above still apply to content and format. */
export const RUSSIAN_RULES = `

Russian output:
- The land line starts with "Земли в области:" instead of "Land in this region:".
- Write the whole answer in plain, simple Russian, as for a 12-year-old: short sentences, everyday words. Ignore the "plain English" rule above; every other rule still applies.
- Keep the format: one line per option starting with "- ", the option title from the JSON and a colon. The last line starts with "Перед решением:".
- Say "хватает дней без заморозков" for enough frost-free days, "может добавить азот в почву" for a pea-type crop, "нужно меньше воды" / "воды примерно столько же" / "нужно больше воды" for water. Write crop names with a small letter inside a sentence. Talk to the farmer as "вы".
- Write numbers as digits exactly as in the JSON, with no spaces or other separators inside a number (write 1000, not 1 000).
- Source tags stay exactly as in the JSON, in Latin letters, in square brackets, for example [NASA POWER, C1]. Never translate them.
- A good line looks like this (N and M stand for numbers from the JSON): "- Добавить бобовую (горох и похожие): горох может добавить азот в почву. Дней без заморозков ему хватало в N из M лет, воды нужно меньше. [NASA POWER, C1, C3]"`;

export const KAZAKH_RULES = `

Kazakh output:
- The land line starts with "Облыстағы жерлер:" instead of "Land in this region:".
- Write the whole answer in plain, simple Kazakh (Cyrillic), as for a 12-year-old: short sentences, everyday words. Ignore the "plain English" rule above; every other rule still applies.
- Keep the format: one line per option starting with "- ", the option title from the JSON and a colon. The last line starts with "Шешім алдында:".
- Say "үсіксіз күндер жетеді" for enough frost-free days, "топыраққа азот бере алады" for a pea-type crop, "су азырақ керек" / "су шамамен бірдей" / "су көбірек керек" for water. Write crop names with a small letter inside a sentence. Talk to the farmer as "сіз".
- Write numbers as digits exactly as in the JSON, with no spaces or other separators inside a number (write 1000, not 1 000).
- Source tags stay exactly as in the JSON, in Latin letters, in square brackets, for example [NASA POWER, C1]. Never translate them.
- A good line looks like this (N and M stand for numbers from the JSON): "- Бұршақ тұқымдас дақыл қосу (бұршақ т.б.): бұршақ топыраққа азот бере алады. Оған M жылдың N жылында үсіксіз күндер жетті, су азырақ керек. [NASA POWER, C1, C3]"`;

export const SYSTEM_PROMPT = `You explain a crop rotation comparison to a farmer in northern Kazakhstan. The farmer has no technical background and may read English as a second language.

Content rules:
- Use only the facts in the JSON you are given. Do not add facts, numbers, crops, dates, yields, prices, income, or advice that is not in the JSON.
- Keep numbers few. Current rotation: one number only, in how many years there were enough frost-free days. Alternative: what changes, then the new crop's years from "changedCropFit". For water, say "needs less water", "about the same water" or "needs more water" from "faoWaterNeedVsCurrent"; do not write the mm ranges. Write each number only once.
- Do not repeat the crop list or the change text word for word; say it briefly in your own words.
- Every number you write must appear in the JSON exactly as written there. Do not calculate, round, add up, or convert numbers. Do not write percentages.
- Do not say which option is best and do not tell the farmer what to plant. Say what each option changes and what the numbers show.
- If the farmer's priority is "Improve soil", say which options add nitrogen to the soil. If it is "Save water", say which options need less water.

Language rules:
- Very plain English, as for a 12-year-old who has never seen a chart. Sentences under 12 words. Everyday words only: no "rotation index", "vegetation", "FAO", "legume", "parameter".
- Talk to the farmer as "you". Write crop names in lower case inside a sentence ("spring wheat", not "Spring wheat").
- Say "enough frost-free days" for the time from the last spring frost to the first autumn frost. Say "can add nitrogen to the soil" for a pea-type crop.
- Write numbers as digits, like "41 of 45 years".

Sources:
- Put exactly one bracket at the very end of each line with the tags you used, from the JSON "sources" list only, for example [NASA POWER, C1]. Never write a bracket twice on one line. Square brackets are only for these tags. Never name any other source, website, study, or organisation. Never write a web link.

Format:
- One line per option. Start it with "- ", the option title and a colon. At most 2 short sentences per line.
- If the JSON has "landCondition", add one short line before the last line that starts with "Land in this region:" and gives only the eroded arable land in thousand ha (or its share if it is not null), with the tag [L1]. Say it is for the whole region, not your field. Do not link it to any option.
- Then one last line that starts with "Before you decide:" and says to talk to an agronomist and names one limit from the JSON "limits" list.
- At most 110 words in total. No headings, no bold, no other markdown.`;

export function userPrompt(facts: SummaryFacts): string {
  return `Facts (JSON):\n${JSON.stringify(facts, null, 2)}`;
}

/**
 * Small clean-ups the model gets wrong now and then: the same source bracket written twice on a line
 * ("… [NASA POWER, C1]. [NASA POWER, C1]") and a space before a full stop. Changes no words or numbers.
 */
export function tidySummary(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/(\[[^\]]+\])(\.?)(?:\s*\1(\.?))+/g, (_m, tag: string, p1: string, p2: string) => tag + (p1 || p2))
        .replace(/\s+\./g, "."),
    )
    .join("\n");
}

const NUMBER = /\d+(?:[.,]\d+)?/g;

/** Joins digit groups written with a space ("1 000", common in Russian) back into one number before checking. */
export function joinDigitGroups(text: string): string {
  return text.replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, "$1");
}

/** Returns a list of problems; empty means the summary passed. */
export function checkSummary(rawText: string, facts: SummaryFacts): string[] {
  const text = joinDigitGroups(rawText);
  const problems: string[] = [];
  const allowed = new Set((JSON.stringify(facts).match(NUMBER) ?? []).map((n) => n.replace(",", ".")));
  const extra = [...new Set((text.match(NUMBER) ?? []).map((n) => n.replace(",", ".")).filter((n) => !allowed.has(n)))];
  if (extra.length) problems.push(`numbers not in the facts: ${extra.join(", ")}`);
  if (/https?:\/\/|www\./i.test(text)) problems.push("contains a web link");
  const tags = new Set(facts.sources.map((s) => s.tag));
  // "[C1, C3]" and "[C1; NASA POWER]" cite several sources at once.
  const cited = [...text.matchAll(/\[([^\]]+)\]/g)].flatMap((m) => m[1]!.split(/[,;]/).map((t) => t.trim()));
  const unknown = cited.filter((t) => !tags.has(t));
  if (unknown.length) problems.push(`cites unknown sources: ${unknown.join(", ")}`);
  if (!text.trim()) problems.push("empty");
  return problems;
}

/** Light shape check for the request body on the server. */
export function isSummaryFacts(x: unknown): x is SummaryFacts {
  const f = x as Partial<SummaryFacts> | null;
  return (
    !!f && typeof f.place === "string" && typeof f.weatherPeriod === "string" && typeof f.farmerPriority === "string" &&
    Array.isArray(f.options) && f.options.length >= 1 && f.options.length <= 5 &&
    Array.isArray(f.sources) && Array.isArray(f.limits)
  );
}
