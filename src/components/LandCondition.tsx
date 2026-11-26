"use client";

import { copy, useLang, type Lang } from "@/lib/i18n/lang";
import { LOCALE } from "@/lib/i18n/format";
import { erodedArableShare, KZ_DEGRADED_SHARE_2019, LAND_SOURCES, PLACE_REGION, REGION_LAND, type LandSourceTag } from "@/lib/land/kz";
import styles from "./ThreatCard.module.css";

const num = (lang: Lang, v: number) => v.toLocaleString(LOCALE[lang], { maximumFractionDigits: 2 });

const T = copy(
  {
    title: (region: string) => `Land condition: ${region}`,
    official: "Official data",
    arable: (eroded: string, share: string | null, arable: string | null) =>
      `Eroded arable land: ${eroded} thousand ha${share && arable ? ` (about ${share}% of ${arable} thousand ha of arable land; our calculation)` : ""}.`,
    degree: (slight: string, strong: string) => `Mostly slight: ${slight} thousand ha slightly eroded, ${strong} medium and strongly eroded.`,
    farmland: (all: string, water: string, wind: string) => `All eroded farmland: ${all} thousand ha (by water ${water}, by wind ${wind}).`,
    national: (pct: string) => `Kazakhstan as a whole: ${pct}% of land degraded (2019).`,
    note: "As of 1 November 2022. Region-wide totals from the Ministry of Ecology's national environment report; they do not describe your own field.",
    noRegion: "Official land figures are shown for the four demo places (Akmola, Kostanay and North Kazakhstan regions).",
    source: (tag: string, title: string) => `Source ${tag}: ${title}`,
  },
  {
    title: (region: string) => `Состояние земель: ${region}`,
    official: "Официальные данные",
    arable: (eroded: string, share: string | null, arable: string | null) =>
      `Эродированная пашня: ${eroded} тыс. га${share && arable ? ` (около ${share}% от ${arable} тыс. га пашни; наш расчёт)` : ""}.`,
    degree: (slight: string, strong: string) => `В основном слабо: ${slight} тыс. га слабоэродированной, ${strong} средне- и сильноэродированной.`,
    farmland: (all: string, water: string, wind: string) => `Всего эродированных с/х угодий: ${all} тыс. га (водная эрозия ${water}, ветровая ${wind}).`,
    national: (pct: string) => `По Казахстану в целом: ${pct}% земель деградировано (2019).`,
    note: "На 1 ноября 2022 года. Итоги по области из национального доклада Минэкологии; они не описывают ваше поле.",
    noRegion: "Официальные данные о землях показаны для четырёх демо-мест (Акмолинская, Костанайская и Северо-Казахстанская области).",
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

/** Official land-condition figures for the region of the chosen place, with sources. */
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
        {t.title(lang === "ru" ? r.nameRu : r.name)}
      </h3>
      <p className={styles.provenance}>{t.official}</p>
      <ul className={styles.bodyList}>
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
      <p className={styles.compare}>{t.note}</p>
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
            , {s.publisher}, {readLabel} {s.read}.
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
