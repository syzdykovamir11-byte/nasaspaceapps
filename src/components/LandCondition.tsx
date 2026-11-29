"use client";

import { copy, useLang, type Lang } from "@/lib/i18n/lang";
import { fullDate, LOCALE } from "@/lib/i18n/format";
import { erodedArableShare, KZ_DEGRADED_SHARE_2019, LAND_SOURCES, PLACE_REGION, REGION_LAND, type LandSourceTag, type RegionId } from "@/lib/land/kz";
import styles from "./ThreatCard.module.css";

const num = (lang: Lang, v: number) => v.toLocaleString(LOCALE[lang], { maximumFractionDigits: 2 });

/** Region name as it reads inside the title ("Land in …" / «Земли …»: Russian needs the genitive). Display only. */
const REGION_TITLE: Record<RegionId, { en: string; ru: string }> = {
  akmola: { en: "Akmola region", ru: "Акмолинской области" },
  kostanay: { en: "Kostanay region", ru: "Костанайской области" },
  "north-kazakhstan": { en: "North Kazakhstan region", ru: "Северо-Казахстанской области" },
};

const T = copy(
  {
    title: (region: string) => `Land in ${region}`,
    leadShare: (share: string) => `About ${share}% of the region's arable land has erosion`,
    leadHa: (eroded: string) => `${eroded} thousand ha of the region's arable land has erosion`,
    asOfCalc: "we calculated it from official data as of 1 November 2022",
    asOf: "official data as of 1 November 2022",
    notYours: "This is not about your field.",
    more: "More",
    official: "Official data: Ministry of Ecology's national environment report, as of 1 November 2022.",
    arable: (eroded: string, share: string | null, arable: string | null) =>
      `Arable land with erosion: ${eroded} thousand ha${share && arable ? `, about ${share}% of all arable land in the region (${arable} thousand ha; we calculated the percentage)` : ""}.`,
    degree: (slight: string, strong: string) => `Mostly slight: ${slight} thousand ha slight, ${strong} thousand ha medium and strong.`,
    farmland: (all: string, water: string, wind: string) =>
      `All farmland with erosion: ${all} thousand ha (washed away by water ${water}, blown away by wind ${wind}).`,
    national: (pct: string) => `For comparison, all of Kazakhstan: ${pct}% of land degraded (2019).`,
    note: "These are totals for the whole region; they do not describe your own field.",
    noRegion:
      "This tool has official land figures only for the regions of the saved towns (Akmola, Kostanay, North Kazakhstan), not for a field you draw on the map. Pick one of the saved towns to see them.",
    source: (tag: string, title: string) => `Source ${tag}: ${title}`,
  },
  {
    title: (region: string) => `Земли ${region}`,
    leadShare: (share: string) => `Около ${share}% пашни области затронуто эрозией`,
    leadHa: (eroded: string) => `${eroded} тыс. га пашни области затронуто эрозией`,
    asOfCalc: "посчитано нами по официальным данным на 1 ноября 2022 г.",
    asOf: "официальные данные на 1 ноября 2022 г.",
    notYours: "Это не описание вашего поля.",
    more: "Подробнее",
    official: "Официальные данные: национальный доклад Минэкологии, на 1 ноября 2022 г.",
    arable: (eroded: string, share: string | null, arable: string | null) =>
      `Пашня с эрозией: ${eroded} тыс. га${share && arable ? `, около ${share}% всей пашни области (${arable} тыс. га; процент посчитали мы)` : ""}.`,
    degree: (slight: string, strong: string) => `В основном слабая: ${slight} тыс. га слабая, ${strong} тыс. га средняя и сильная.`,
    farmland: (all: string, water: string, wind: string) =>
      `Все с/х угодья с эрозией: ${all} тыс. га (смыв водой ${water}, выдувание ветром ${wind}).`,
    national: (pct: string) => `Для сравнения, весь Казахстан: ${pct}% земель деградировано (2019).`,
    note: "Это итоги по всей области; они не описывают ваше поле.",
    noRegion:
      "В этом инструменте официальные данные о землях есть только для областей сохранённых городов (Акмолинская, Костанайская, Северо-Казахстанская), а не для поля, нарисованного на карте. Выберите один из сохранённых городов, чтобы их увидеть.",
    source: (tag: string, title: string) => `Источник ${tag}: ${title}`,
  },
);

function Src({ tag }: { tag: LandSourceTag }) {
  const lang = useLang();
  const s = LAND_SOURCES[tag];
  return (
    <a href={`#src-${tag}`} className={styles.src} aria-label={T[lang].source(tag, lang === "ru" ? s.titleRu : s.title)}>
      [{tag}]
    </a>
  );
}

/** Official land-condition figures for the region of the chosen place: one plain line, the rest under "More". */
export function LandCondition({ placeId }: { placeId: string }) {
  const lang = useLang();
  const t = T[lang];
  const regionId = PLACE_REGION[placeId];
  if (!regionId) {
    return (
      <section className={styles.actionsNow}>
        <p className={styles.compare}>{t.noRegion}</p>
      </section>
    );
  }
  const r = REGION_LAND[regionId];
  const share = erodedArableShare(r);
  const n = (v: number) => num(lang, v);
  return (
    <section className={styles.actionsNow} aria-labelledby="land-condition">
      <h3 id="land-condition" className={styles.actionsTitle}>
        {t.title(REGION_TITLE[regionId][lang])}
      </h3>
      <p className={styles.compare}>
        {share === null ? t.leadHa(n(r.erodedArable)) : t.leadShare(n(share))} ({share === null ? t.asOf : t.asOfCalc}{" "}
        <Src tag="L1" />
        ). {t.notYours}
      </p>
      <details className={styles.details}>
        <summary>{t.more}</summary>
        <p>{t.official}</p>
        <ul>
          <li>
            {t.arable(n(r.erodedArable), share === null ? null : n(share), r.arable === null ? null : n(r.arable))} <Src tag="L1" />
          </li>
          <li>
            {t.degree(n(r.erodedArableSlight), n(r.erodedArableStrong))} <Src tag="L1" />
          </li>
          <li>
            {t.farmland(n(r.erodedAgri), n(r.erodedAgriWater), n(r.erodedAgriWind))} <Src tag="L1" />
          </li>
          <li>
            {t.national(n(KZ_DEGRADED_SHARE_2019))} <Src tag="L2" />
          </li>
        </ul>
        <p>{t.note}</p>
      </details>
    </section>
  );
}

/** Source list for the Sources tab. */
export function LandSources({ readLabel }: { readLabel: string }) {
  const lang = useLang();
  return (
    <ul>
      {(Object.keys(LAND_SOURCES) as LandSourceTag[]).map((tag) => {
        const s = LAND_SOURCES[tag];
        return (
          <li key={tag} id={`src-${tag}`}>
            [{tag}]{" "}
            <a href={s.url} target="_blank" rel="noreferrer">
              {lang === "ru" ? s.titleRu : s.title}
            </a>
            , {s.publisher}, {readLabel} {fullDate(lang, s.read)}.
            {tag === "L3" &&
              (lang === "ru"
                ? " Только для справки: значения повторяются годами, по Костанайской области необъяснимый скачок в 2023 году, а данные 2025 года — из нового частичного обследования; в результатах не используются."
                : " For reference only: values repeat over many years, Kostanay jumps without explanation in 2023, and 2025 comes from a new partial survey; not used in the results.")}
          </li>
        );
      })}
    </ul>
  );
}
