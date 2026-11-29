import type { Level } from "@/lib/indices/rank";
import type { SeasonSummary, ThreatResult } from "@/lib/indices/threats";
import { formatDoy, type FrostDates } from "@/lib/crops/frostDates";
import { ACTION_SOURCES, ACTIONS, type ActionSourceTag, type SourcedLine } from "@/lib/indices/actions";
import { formatWindow } from "@/lib/indices/format";
import { GRID_LAT_DEG, GRID_LON_DEG } from "@/lib/power/grid";
import type { PowerSeries } from "@/lib/power/types";
import { copy, useLang, type Lang } from "@/lib/i18n/lang";
import { daysWord } from "@/lib/i18n/format";
import styles from "./ThreatCard.module.css";

export const LEVEL_WORD: Record<Lang, Record<Level, string>> = {
  en: { unusual: "Unusual", watch: "Watch", normal: "Normal" },
  ru: { unusual: "Необычно", watch: "Внимание", normal: "Норма" },
};

/** Plain meaning of each level, said next to the level word and in the headline. Same cut-offs as the words. */
export const LEVEL_PHRASE: Record<Lang, Record<Level, string>> = {
  // "normal" only means "not among the worst 25%", so it also covers unusually good seasons: say "not worse".
  en: { unusual: "much worse than usual", watch: "worse than usual", normal: "not worse than usual" },
  ru: { unusual: "намного хуже обычного", watch: "хуже обычного", normal: "не хуже обычного" },
};

interface Copy {
  title: string;
  /** Definition shown below the measured value. */
  description: string;
  compare: string;
  howWeKnow: (seasonWindow: string) => string;
  parameter: string;
  /** Unit for the history chart and the median line; a function so Russian can decline "days". */
  unit: (v: number) => string;
  /** Unit after "to N" in a range ("до 21 дня", "до 25 дней"); same as unit in English. */
  unitUpto: (v: number) => string;
  /** Unit as a column or axis label, without a number ("days", "дней"). */
  unitLabel: string;
  /** What rank 1 means. */
  rankOne: string;
  /** Text next to the big number. */
  metricUnit: (v: number) => string;
  format: (v: number) => string;
  /** Data source line under the number. */
  provenance: string;
  /** Extra "How we know" text about where the values come from. */
  dataNote?: string;
  /** Short note right after the value in the row, e.g. that it is a model estimate. */
  valueNote?: string;
}

const COPY: Record<Lang, Record<ThreatResult["id"], Copy>> = {
  en: {
    dry: {
      title: "Longest dry spell",
      description: "The most days in a row with almost no rain or snow.",
      compare: "the dry spell was this long or longer",
      howWeKnow: (w) =>
        `Index: CDD, the largest number of consecutive days with precipitation below 1 mm (ETCCDI definition). Counted here only inside the season window (${w}), so spells are cut at its edges.`,
      parameter: "PRECTOTCORR (corrected precipitation)",
      unit: (v) => daysWord("en", v),
      unitUpto: (v) => daysWord("en", v),
      unitLabel: "days",
      rankOne: "longest dry spell",
      metricUnit: (v) => daysWord("en", v),
      format: formatNum,
      provenance: "NASA POWER",
    },
    frost: {
      title: "Frost days",
      description: "Days when the air got colder than 0\u00a0°C at some point.",
      compare: "there were this many frost days or more",
      howWeKnow: (w) =>
        `Index: FD, the count of days when the daily minimum temperature is below 0\u00a0°C (ETCCDI definition). Counted here only inside the season window (${w}), not over the whole year.`,
      parameter: "T2M_MIN (daily minimum air temperature at 2 m)",
      unit: (v) => daysWord("en", v),
      unitUpto: (v) => daysWord("en", v),
      unitLabel: "days",
      rankOne: "most frost days",
      metricUnit: (v) => daysWord("en", v),
      format: formatNum,
      provenance: "NASA POWER",
    },
    soil: {
      title: "Soil moisture",
      description: "How wet the soil around the roots was this season.",
      compare: "the soil was this dry or drier",
      howWeKnow: (w) =>
        `Index: the average of NASA POWER daily root-zone soil wetness (GWETROOT) over the season window (${w}). This is a model estimate from the MERRA-2 reanalysis, not a measurement in a field. A lower value is ranked as worse.`,
      parameter: "GWETROOT (root zone soil wetness, 0 to 1, unitless)",
      unit: () => "of 1",
      unitUpto: () => "of 1",
      unitLabel: "scale 0–1",
      rankOne: "driest soil",
      metricUnit: () => "of 1 (0 = dry, 1 = soaked)",
      format: (v) => v.toFixed(2),
      provenance: "NASA POWER · Model estimate",
      valueNote: "estimate",
      dataNote: "It does not show how much water a crop can use in your soil type; a soil test or a moisture probe in the field does that.",
    },
  },
  ru: {
    dry: {
      title: "Дольше всего без дождя",
      description: "Больше всего дней подряд почти без дождя и снега.",
      compare: "период без дождя был таким же или длиннее",
      howWeKnow: (w) =>
        `Индекс: CDD, наибольшее число дней подряд с осадками меньше 1 мм (определение ETCCDI). Здесь считается только внутри окна сезона (${w}), поэтому периоды обрезаются на его границах.`,
      parameter: "PRECTOTCORR (скорректированные осадки)",
      unit: (v) => daysWord("ru", v),
      unitUpto: daysUptoRu,
      unitLabel: "дней",
      rankOne: "дольше всего без дождя",
      metricUnit: (v) => daysWord("ru", v),
      format: formatNumRu,
      provenance: "NASA POWER",
    },
    frost: {
      title: "Дни с заморозком",
      description: "Дни, когда воздух хоть раз за сутки был холоднее 0\u00a0°C.",
      compare: "дней с заморозком было столько же или больше",
      howWeKnow: (w) =>
        `Индекс: FD, число дней, когда суточный минимум температуры ниже 0\u00a0°C (определение ETCCDI). Здесь считается только внутри окна сезона (${w}), а не за весь год.`,
      parameter: "T2M_MIN (суточный минимум температуры воздуха на высоте 2 м)",
      unit: (v) => daysWord("ru", v),
      unitUpto: daysUptoRu,
      unitLabel: "дней",
      rankOne: "больше всего дней с заморозками",
      metricUnit: (v) => daysWord("ru", v),
      format: formatNumRu,
      provenance: "NASA POWER",
    },
    soil: {
      title: "Влажность почвы",
      description: "Насколько влажной была почва у корней в этом сезоне.",
      compare: "почва была такой же сухой или суше",
      howWeKnow: (w) =>
        `Индекс: среднее суточной влажности почвы в корневом слое NASA POWER (GWETROOT) за окно сезона (${w}). Это модельная оценка реанализа MERRA-2, а не измерение в поле. Меньшее значение считается худшим.`,
      parameter: "GWETROOT (влажность почвы в корневом слое, от 0 до 1, без единиц)",
      unit: () => "из 1",
      unitUpto: () => "из 1",
      unitLabel: "шкала 0–1",
      rankOne: "самая сухая почва",
      metricUnit: () => "из 1 (0 — сухая, 1 — полностью насыщена водой)",
      format: (v) => v.toFixed(2).replace(".", ","),
      provenance: "NASA POWER · Модельная оценка",
      valueNote: "оценка",
      dataNote: "Это не показывает, сколько воды культура может взять в вашем типе почвы; это покажет анализ почвы или датчик влажности в поле.",
    },
  },
};

const UI = copy(
  {
    forThisPlace: (w: string) => `${w} for this place`,
    source: (tag: string, title: string) => `Source ${tag}: ${title}`,
    areaAverage: "Area average",
    compareSeasons: "Compare with other seasons",
    rank: (r: number, of: number, tied: number, rankOne: string) =>
      `Rank ${r} of ${of} seasons${tied > 0 ? `, shared with ${tied} other${tied === 1 ? "" : "s"}` : ""} (1 = ${rankOne}).`,
    worse: (n: number, past: number, others: string, compare: string) => `In ${n} of ${past} other seasons (${others}) ${compare}.`,
    spread: (med: string, medUnit: string, min: string, max: string, maxUnit: string) =>
      `Middle of the other seasons: about ${med} ${medUnit} (from ${min} to ${max} ${maxUnit}).`,
    medianNote: (others: string) =>
      `\u201cMiddle\u201d is the median of the other seasons (${others}): the middle value when they are put in order. The range is their lowest and highest value.`,
    whatYouCanDo: "What you can do",
    frostDates: (period: string, sm: string, s9: string, am: string, a9: string) =>
      `Last spring frost: usually around ${sm}; in 9 of 10 years by ${s9}. First autumn frost: usually around ${am}; in 9 of 10 years on ${a9} or later. (NASA POWER, ${period})`,
    frostDatesNote:
      "Frost dates: a day when the air at 2\u00a0m (averaged over the grid cell around the point) was colder than 0\u00a0\u00b0C. \u201cUsually\u201d is the median year. \u201cIn 9 of 10 years\u201d is the 90th percentile for the last spring frost and the 10th percentile for the first autumn frost.",
    askAgronomist: "Ask your agronomist",
    howWeKnow: "More: how we know",
    moreAbout: "Details",
    actionsTitle: (latest: boolean, year: number) => (latest ? "What you can do this year" : `What could help after a season like ${year}`),
    actionsNone: (latest: boolean, year: number) =>
      `No extra tips: in ${latest ? "this season" : year} none of the three was among the worst quarter of seasons here (about 1 season in 4). General tips are inside the rows above.`,
    data: (param: string, lat: string, lon: string, start: string, end: string, dl: string, glat: number, glon: number) =>
      `Data: NASA POWER Daily API, parameter ${param}, point ${lat}° N ${lon}° E, ${start} to ${end}, downloaded ${dl}. POWER weather data sits on a ${glat}° latitude by ${glon}° longitude grid, so this describes the surrounding area, not one field.`,
    colour:
      "Colour: compared with this place's other seasons since 1981. Among the worst 10% is \u201cUnusual\u201d, among the worst 25% is \u201cWatch\u201d. These cut-offs are a team choice, not a crop-damage threshold.",
    historyCaption: (title: string, unit: string, year: number) => `${title}, ${unit}. Each bar is one season; ${year} is highlighted. Tap a bar to open that season.`,
  },
  {
    forThisPlace: (w: string) => `${w} для этого места`,
    source: (tag: string, title: string) => `Источник ${tag}: ${title}`,
    areaAverage: "Среднее по территории",
    compareSeasons: "Сравнить с другими сезонами",
    rank: (r: number, of: number, tied: number, rankOne: string) =>
      `Место ${r} из ${of} сезонов${tied > 0 ? `, наравне ещё с ${tied}` : ""} (1 = ${rankOne}).`,
    worse: (n: number, past: number, others: string, compare: string) => `В ${n} из ${past} других сезонов (${others}) ${compare}.`,
    spread: (med: string, medUnit: string, min: string, max: string, maxUnit: string) =>
      `Середина других сезонов: около ${med} ${medUnit} (от ${min} до ${max} ${maxUnit}).`,
    medianNote: (others: string) =>
      `«Середина» — это медиана других сезонов (${others}): среднее значение, если выстроить их по порядку. Диапазон — их наименьшее и наибольшее значение.`,
    whatYouCanDo: "Что можно сделать",
    frostDates: (period: string, sm: string, s9: string, am: string, a9: string) =>
      `Последний весенний заморозок: обычно около ${sm}; в 9 годах из 10 — не позже ${s9}. Первый осенний заморозок: обычно около ${am}; в 9 годах из 10 — ${a9} или позже. (NASA POWER, ${period})`,
    frostDatesNote:
      "Даты заморозков: день, когда воздух на высоте 2 м (среднее по ячейке сетки вокруг точки) был холоднее 0 °C. «Обычно» — медианный год. «В 9 годах из 10» — 90-й процентиль для последнего весеннего заморозка и 10-й процентиль для первого осеннего.",
    askAgronomist: "Спросите агронома",
    howWeKnow: "Подробнее: откуда мы это знаем",
    moreAbout: "Подробнее",
    actionsTitle: (latest: boolean, year: number) => (latest ? "Что можно сделать в этом году" : `Что могло бы помочь после такого сезона, как ${year}`),
    actionsNone: (latest: boolean, year: number) =>
      `Дополнительных советов нет: ${latest ? "в этом сезоне" : `в ${year} году`} ни один из трёх показателей не попал в худшую четверть сезонов здесь (примерно 1 сезон из 4). Общие советы — внутри строк выше.`,
    data: (param: string, lat: string, lon: string, start: string, end: string, dl: string, glat: number, glon: number) =>
      `Данные: NASA POWER Daily API, параметр ${param}, точка ${lat}° с. ш. ${lon}° в. д., с ${start} по ${end}, загружено ${dl}. Погода POWER задана на сетке ${glat}° по широте на ${glon}° по долготе, поэтому это описание окружающей территории, а не одного поля.`,
    colour:
      "Цвет: сравнение с другими сезонами этого места с 1981 года. Среди худших 10% — «Необычно», среди худших 25% — «Внимание». Эти пороги выбрала команда; это не порог повреждения посевов.",
    historyCaption: (title: string, unit: string, year: number) => `${title}, ${unit}. Один столбик — один сезон; ${year} выделен. Нажмите на столбик, чтобы открыть тот сезон.`,
  },
);

interface Props {
  threat: ThreatResult;
  summary: SeasonSummary;
  series: PowerSeries;
  onPickYear: (year: number) => void;
  /** Frost dates for this place, shown on the frost card next to the sowing advice. */
  frostDates: FrostDates | null;
  frostPeriod: string;
}

function ActionSrc({ tag }: { tag: ActionSourceTag }) {
  const lang = useLang();
  return (
    <a href={`#src-${tag}`} className={styles.src} aria-label={UI[lang].source(tag, ACTION_SOURCES[tag].title)}>
      [{tag}]
    </a>
  );
}

export const threatTitle = (lang: Lang, id: ThreatResult["id"]) => COPY[lang][id].title;

/** The row's value with its unit and source, for the print sheet: "16 days (NASA POWER)". */
export function threatValueText(lang: Lang, threat: ThreatResult): string {
  const c = COPY[lang][threat.id];
  const v = threat.ranking.value;
  return `${c.format(v)} ${c.metricUnit(v)} (${c.provenance})`;
}

/** "29 of 45 other seasons (1981–2025) had a dry spell this long or longer." for the print sheet. */
export function threatCompareText(lang: Lang, threat: ThreatResult, summary: SeasonSummary): string {
  const r = threat.ranking;
  return UI[lang].worse(r.asBadOrWorse, r.pastCount, `${summary.firstOtherYear}–${summary.lastOtherYear}`, COPY[lang][threat.id].compare);
}

/**
 * One threat as a single row the farmer can open: icon, title, level word and its plain meaning, the value and a
 * plain definition. Opening it shows the comparison with other seasons, what to do, and how it is measured.
 * The shape of the icon differs by level, so colour is never the only signal.
 */
export function ThreatItem({ threat, summary, series, onPickYear, frostDates, frostPeriod }: Props) {
  const lang = useLang();
  const t = UI[lang];
  const actions = ACTIONS[threat.id];
  const c = COPY[lang][threat.id];
  const r = threat.ranking;
  const others = `${summary.firstOtherYear}–${summary.lastOtherYear}`;
  return (
    <li className={`${styles.item} ${styles[r.level]}`}>
      <details className={styles.itemDetails}>
        <summary>
          <span className={styles.rowMain}>
            <span className={styles.rowHead}>
              <LevelIcon level={r.level} />
              <span className={styles.rowTitle}>{c.title}</span>
              <span className={styles.word}>{LEVEL_WORD[lang][r.level]}</span>
            </span>
            <span className={styles.rowText}>
              <span className={styles.rowPhrase}>{LEVEL_PHRASE[lang][r.level]}</span>
              {" · "}
              <strong className={styles.rowValue}>
                {c.format(r.value)} {c.metricUnit(r.value)}
              </strong>
              {c.valueNote && `, ${c.valueNote}`}. {c.description}
            </span>
          </span>
        </summary>
        <div className={styles.itemBody}>
          <p className={styles.provenance}>
            {c.provenance} · {formatWindow(summary.window, lang)} {summary.year} · {t.areaAverage}
          </p>
          <h4 className={styles.bodyTitle}>{t.compareSeasons}</h4>
          <SeasonHistory history={threat.history} year={summary.year} copy={c} onPickYear={onPickYear} />
          <p className={styles.compare}>
            {t.worse(r.asBadOrWorse, r.pastCount, others, c.compare)}{" "}
            {t.spread(c.format(r.pastMedian), c.unit(r.pastMedian), c.format(r.pastMin), c.format(r.pastMax), c.unitUpto(r.pastMax))}
          </p>
          {/* Frost dates sit before the tips, so the frost tip's "row above" pointer is true here and in ActionsNow. */}
          {threat.id === "frost" && frostDates && (
            <p className={styles.compare}>
              {t.frostDates(
                frostPeriod,
                formatDoy(frostDates.springMedian, lang),
                formatDoy(frostDates.spring9of10, lang),
                formatDoy(frostDates.autumnMedian, lang),
                formatDoy(frostDates.autumn9of10, lang),
              )}
            </p>
          )}
          <h4 className={styles.bodyTitle}>{t.whatYouCanDo}</h4>
          <ul className={styles.bodyList}>
            {actions.doNow.map((a) => (
              <li key={a.text}>
                {lang === "ru" ? a.textRu : a.text} <ActionSrc tag={a.source} />
              </li>
            ))}
          </ul>
          <h4 className={styles.bodyTitle}>{t.askAgronomist}</h4>
          <ul className={styles.bodyList}>
            {actions.askAgronomist.map((a) => (
              <li key={a.text}>
                {lang === "ru" ? a.textRu : a.text} <ActionSrc tag={a.source} />
              </li>
            ))}
          </ul>
          <details className={styles.details}>
            <summary>{t.howWeKnow}</summary>
            <p>
              {t.rank(threat.rank, threat.rankOf, threat.tiedWith, c.rankOne)} {t.medianNote(others)}
            </p>
            {threat.id === "frost" && frostDates && <p>{t.frostDatesNote}</p>}
            <p>{c.howWeKnow(formatWindow(summary.window, lang))}</p>
            {c.dataNote && <p>{c.dataNote}</p>}
            <p>
              {t.data(
                c.parameter,
                series.lat.toFixed(2),
                series.lon.toFixed(2),
                series.start,
                series.end,
                threat.id === "soil" && series.soilSource ? series.soilSource.downloaded : series.source.downloaded,
                GRID_LAT_DEG,
                GRID_LON_DEG,
              )}
            </p>
            <p>{t.colour}</p>
          </details>
        </div>
      </details>
    </li>
  );
}

/**
 * The first things to do, shown openly under the rows, only for threats that were worse than usual this season.
 * Same sourced lines as inside each row; nothing new is claimed here.
 */
export function ActionsNow({ threats, year, latest }: { threats: ThreatResult[]; year: number; latest: boolean }) {
  const lang = useLang();
  const t = UI[lang];
  const worse = threats.filter((th) => th.ranking.level !== "normal");
  return (
    <section className={styles.actionsNow} aria-labelledby="actions-now">
      <h3 id="actions-now" className={styles.actionsTitle}>{t.actionsTitle(latest, year)}</h3>
      {worse.length === 0 ? (
        <p className={styles.compare}>{t.actionsNone(latest, year)}</p>
      ) : (
        <ul className={styles.bodyList}>
          {tipsOnce(worse).map(({ line: a, ids }) => (
            <li key={`${a.source}-${a.quote}`}>
              <strong>{ids.map((id, i) => lowerAfterFirst(COPY[lang][id].title, i)).join(", ")}:</strong>{" "}
              {lang === "ru" ? a.textRu : a.text} <ActionSrc tag={a.source} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Each tip once, with the rows it belongs to. The dry-spell and soil rows share the same sourced line (same quote),
 * so when both are worse it is shown once under both titles instead of twice.
 */
function tipsOnce(worse: ThreatResult[]): { line: SourcedLine; ids: ThreatResult["id"][] }[] {
  const out: { line: SourcedLine; ids: ThreatResult["id"][] }[] = [];
  for (const th of worse) {
    for (const line of ACTIONS[th.id].doNow) {
      const same = out.find((o) => o.line.source === line.source && o.line.quote === line.quote && o.line.text === line.text);
      if (same) same.ids.push(th.id);
      else out.push({ line, ids: [th.id] });
    }
  }
  return out;
}

/** Lower-case a title after the first in a list, so "Longest dry spell, soil moisture" reads as one phrase. */
function lowerAfterFirst(s: string, i: number): string {
  return i === 0 ? s : s.charAt(0).toLowerCase() + s.slice(1);
}

/** One plain sentence with each threat and the plain meaning of its level, for the screen-reader status and the print sheet. */
export function seasonHeadline(lang: Lang, threats: ThreatResult[]): string {
  return threats.map((th, i) => `${lowerAfterFirst(COPY[lang][th.id].title, i)}: ${LEVEL_PHRASE[lang][th.ranking.level]}`).join("; ") + ".";
}

/** The top of the Season tab: one short line per threat, "Title: plain meaning of its level", with the row's level icon. */
export function SeasonHeadlineList({ threats }: { threats: ThreatResult[] }) {
  const lang = useLang();
  return (
    <ul className={styles.headlineList}>
      {threats.map((th) => (
        <li key={th.id} className={`${styles.headlineItem} ${styles[th.ranking.level]}`}>
          <LevelIcon level={th.ranking.level} />
          <span>
            {COPY[lang][th.id].title}: <span className={styles.rowPhrase}>{LEVEL_PHRASE[lang][th.ranking.level]}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * One bar per season, the shown season highlighted and labelled. Decorative for screen readers:
 * the same choice is in the season list above the cards, and the numbers are in the text.
 */
function SeasonHistory({
  history,
  year,
  copy: c,
  onPickYear,
}: {
  history: { year: number; value: number }[];
  year: number;
  copy: Copy;
  onPickYear: (y: number) => void;
}) {
  const lang = useLang();
  const max = Math.max(1, ...history.map((h) => h.value));
  const w = 100 / history.length;
  const first = history[0]?.year;
  const last = history[history.length - 1]?.year;
  return (
    <figure className={styles.history}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={styles.historySvg} aria-hidden="true">
        {history.map((h, i) => {
          const hgt = (h.value / max) * 38;
          const active = h.year === year;
          return (
            <g key={h.year} className={styles.barHit} onClick={() => onPickYear(h.year)}>
              <title>{`${h.year}: ${c.format(h.value)} ${c.unit(h.value)}`}</title>
              <rect x={i * w} y={0} width={w} height={40} fill="transparent" />
              <rect
                x={i * w + w * 0.15}
                y={40 - Math.max(hgt, 0.6)}
                width={w * 0.7}
                height={Math.max(hgt, 0.6)}
                className={active ? styles.barActive : styles.bar}
              />
            </g>
          );
        })}
      </svg>
      <figcaption className={styles.historyCaption}>
        <span>{first}</span>
        <span>{UI[lang].historyCaption(c.title, c.unitLabel, year)}</span>
        <span>{last}</span>
      </figcaption>
    </figure>
  );
}

/** Russian "до N дней": genitive singular after numbers ending in 1 (not 11), genitive plural otherwise. */
function daysUptoRu(v: number): string {
  return Number.isInteger(v) && v % 10 === 1 && v % 100 !== 11 ? "дня" : "дней";
}

/** Same as formatNum, with a decimal comma for Russian. */
function formatNumRu(n: number): string {
  return formatNum(n).replace(".", ",");
}

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function LevelIcon({ level }: { level: Level }) {
  // Shape differs by level so colour is never the only signal.
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", "aria-hidden": true, className: styles.icon };
  if (level === "unusual") {
    return (
      <svg {...common}>
        <polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill="currentColor" />
        <rect x="11" y="6" width="2" height="8" fill="var(--surface)" />
        <rect x="11" y="16" width="2" height="2" fill="var(--surface)" />
      </svg>
    );
  }
  if (level === "watch") {
    return (
      <svg {...common}>
        <polygon points="12,2 23,21 1,21" fill="currentColor" />
        <rect x="11" y="9" width="2" height="6" fill="var(--surface)" />
        <rect x="11" y="17" width="2" height="2" fill="var(--surface)" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <polyline points="7,12.5 10.5,16 17,9" fill="none" stroke="var(--surface)" strokeWidth="2.2" />
    </svg>
  );
}
