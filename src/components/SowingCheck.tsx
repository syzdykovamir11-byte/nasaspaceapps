"use client";

import { useId, useMemo } from "react";
import { sowingCheck, type FrostFreeYear } from "@/lib/crops/frost";
import { formatDoy, frostDates } from "@/lib/crops/frostDates";
import { cellSizeKm } from "@/lib/power/grid";
import { copy, useLang, type Lang } from "@/lib/i18n/lang";
import { daysWord, monthNames, plural } from "@/lib/i18n/format";
import styles from "./SowingCheck.module.css";

/** Slider limits. Sowing: 1 Apr – 30 Jun (day of year in a non-leap year). Days: covers every FAO range in the crop table. */
export const SOW_MIN = 91;
export const SOW_MAX = 181;
export const DAYS_MIN = 60;
export const DAYS_MAX = 220;
/** The timeline shows 1 Mar – 30 Nov. */
const AXIS_FROM = 60;
const AXIS_TO = 334;

const yearsOf = (lang: Lang, n: number) => plural(lang, n, lang === "en" ? ["year", "years"] : ["года", "лет", "лет"]);

const T = copy(
  {
    title: "When to sow",
    lead: "Move the sliders: when you sow and how long your crop grows. We show how often there was frost in past years.",
    spring: (med: string, p9: string) => `Last spring frost: usually by ${med}. In 9 of 10 years there were no spring frosts after ${p9}.`,
    autumn: (med: string, p9: string) => `First autumn frost: usually after ${med}. In 9 of 10 years there were no autumn frosts before ${p9}.`,
    datesSource: (period: string) => `Frost dates: NASA POWER, ${period}.`,
    sowLabel: "Sowing date",
    daysLabel: "Days from sowing to harvest",
    harvest: (d: string) => `Harvest about ${d}`,
    harvestLate: "Harvest would fall after 31 Dec",
    sowDefault: "Set to the day after the date when, in 9 of 10 years, spring frosts were already over.",
    sowClamped: (d: string) => `Set to ${d}, the nearest date on the slider.`,
    sowClampedMore: (d: string) => `Why the sowing date starts at ${d}: it is the nearest date the slider allows to the day after the date when, in 9 of 10 years, spring frosts were already over.`,
    daysDefault: (crop: string, n: number) => `Set to ${n} ${daysWord("en", n)}, the shortest time for ${crop} in the FAO guide. Change it for your variety.`,
    yours: "Your value.",
    reset: "Reset",
    result: (ok: number, total: number) => `${ok} of ${total} ${yearsOf("en", total)}`,
    resultText: (period: string) => `had no frost from sowing to harvest (${period}, NASA POWER).`,
    limitShort: "Based on past years: not a forecast and not a yield estimate. Weather for the surrounding area, not exactly your field.",
    more: "More",
    yearsTitle: "Which years had frost",
    springYears: "Frost on or after sowing",
    autumnYears: "Frost before harvest",
    none: "none",
    legendRisk: "Frost possible",
    legendWindow: "Sowing to harvest",
    legendMedian: "Usual date",
    legendMore: "On the strip: the shaded parts are before the 9-in-10 spring date and after the 9-in-10 autumn date. The dashed lines are the usual dates. “Usually” means the median: half of the years earlier, half later.",
    limits: (ns: number, ew: number) =>
      `Frost here means the 2 m air temperature below 0 °C, averaged over about ${ns} × ${ew} km (NASA POWER), not measured at your field. Many crops survive a light frost.`,
    source: (period: string) => `Source: NASA POWER, daily weather, ${period}.`,
    sourceMore: (period: string) => `Variable: NASA POWER T2M_MIN (daily lowest air temperature at 2 m), daily, ${period}.`,
    noData: "There are not enough complete years in the data for this place to check frost dates.",
  },
  {
    title: "Когда сеять",
    lead: "Подвиньте ползунки: когда сеете и сколько растёт культура. Покажем, как часто в прошлые годы был заморозок.",
    spring: (med: string, p9: string) => `Последний весенний заморозок: обычно до ${med}. В 9 годах из 10 после ${p9} весенних заморозков уже не было.`,
    autumn: (med: string, p9: string) => `Первый осенний заморозок: обычно после ${med}. В 9 годах из 10 до ${p9} осенних заморозков ещё не было.`,
    datesSource: (period: string) => `Даты заморозков: NASA POWER, ${period}.`,
    sowLabel: "Дата посева",
    daysLabel: "Дней от посева до уборки",
    harvest: (d: string) => `Уборка примерно ${d}`,
    harvestLate: "Уборка пришлась бы позже 31 декабря",
    sowDefault: "Сейчас стоит день после даты, когда в 9 годах из 10 весенние заморозки уже закончились.",
    sowClamped: (d: string) => `Сейчас стоит ${d} — ближайшая дата на ползунке.`,
    sowClampedMore: (d: string) => `Почему дата посева сначала ${d}: это ближайшая дата, которую позволяет ползунок, к дню после даты, когда в 9 годах из 10 весенние заморозки уже закончились.`,
    daysDefault: (crop: string, n: number) => `Сейчас стоит ${n} ${daysWord("ru", n)} — самый короткий срок для культуры «${crop}» по справочнику FAO. Поменяйте под свой сорт.`,
    yours: "Ваше значение.",
    reset: "Сбросить",
    result: (ok: number, total: number) => `${ok} из ${total} ${plural("ru", total, ["года", "лет", "лет"])}`,
    resultText: (period: string) => `без заморозков от посева до уборки (${period}, NASA POWER).`,
    limitShort: "По прошлым годам: это не прогноз и не оценка урожая. Погода по округе, а не точно по вашему полю.",
    more: "Подробнее",
    yearsTitle: "В какие годы был заморозок",
    springYears: "Заморозок в день посева или позже",
    autumnYears: "Заморозок до уборки",
    none: "нет",
    legendRisk: "Возможен заморозок",
    legendWindow: "От посева до уборки",
    legendMedian: "Обычная дата",
    legendMore: "На полосе: штриховка — до весенней даты «9 лет из 10» и после осенней даты «9 лет из 10». Пунктир — обычные даты. «Обычно» — это медиана: в половине лет раньше, в половине позже.",
    limits: (ns: number, ew: number) =>
      `Заморозок здесь — температура воздуха на высоте 2 м ниже 0 °C, средняя по округе примерно ${ns} × ${ew} км (NASA POWER), а не замер на вашем поле. Многие культуры переносят лёгкий заморозок.`,
    source: (period: string) => `Источник: NASA POWER, погода по дням, ${period}.`,
    sourceMore: (period: string) => `Показатель: NASA POWER T2M_MIN (самая низкая за сутки температура воздуха на высоте 2 м), по дням, ${period}.`,
    noData: "Для этого места в данных недостаточно полных лет, чтобы проверить даты заморозков.",
  },
);

export interface SowingInput {
  /** Day of year; null = the default (day after the 9-in-10 last spring frost). */
  sow: number | null;
  /** null = the default from the rotation's first crop. */
  days: number | null;
}

interface Props {
  ffy: FrostFreeYear[];
  lat: number;
  input: SowingInput;
  onChange: (next: SowingInput) => void;
  /** Default days and where they come from (an FAO crop value). */
  defaultDays: { days: number; crop: string };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pct = (doy: number) => `${((clamp(doy, AXIS_FROM, AXIS_TO) - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100}%`;

/** Summary of the sowing check for the print sheet and the share link; same numbers as the block shows. */
export function resolveSowing(ffy: FrostFreeYear[], input: SowingInput, defaultDays: number) {
  const dates = frostDates(ffy);
  if (!dates) return null;
  const wanted = dates.spring9of10 + 1;
  const sow = input.sow ?? clamp(wanted, SOW_MIN, SOW_MAX);
  const days = input.days ?? defaultDays;
  const rows = sowingCheck(ffy, sow, days);
  // True when the default could not be the day after the 9-in-10 frost because the slider does not reach it.
  const clamped = input.sow === null && wanted !== sow;
  return { dates, sow, days, rows, ok: rows.filter((r) => r.frost === null).length, clamped };
}

export function SowingCheck({ ffy, lat, input, onChange, defaultDays }: Props) {
  const lang = useLang();
  const t = T[lang];
  const id = useId();
  const res = useMemo(() => resolveSowing(ffy, input, defaultDays.days), [ffy, input, defaultDays.days]);
  const months = useMemo(() => monthNames(lang), [lang]);

  if (!res) {
    return (
      <section aria-labelledby={`${id}-h`} className={styles.block}>
        <h3 id={`${id}-h`} className={styles.title}>{t.title}</h3>
        <p className={styles.muted}>{t.noData}</p>
      </section>
    );
  }
  const { dates, sow, days, rows, ok, clamped } = res;
  const harvestDoy = sow + days;
  const period = `${ffy[0]!.year}–${ffy[ffy.length - 1]!.year}`;
  const cell = cellSizeKm(lat);
  const springYears = rows.filter((r) => r.frost === "spring").map((r) => r.year);
  const autumnYears = rows.filter((r) => r.frost === "autumn").map((r) => r.year);
  // Month ticks on the 1st of Mar..Nov (non-leap days of year).
  const ticks = [60, 91, 121, 152, 182, 213, 244, 274, 305].map((d, i) => ({ d, label: months[i + 2]! }));

  return (
    <section aria-labelledby={`${id}-h`} className={styles.block}>
      <h3 id={`${id}-h`} className={styles.title}>{t.title}</h3>
      <p className={styles.lead}>{t.lead}</p>

      <div className={styles.timeline} aria-hidden="true">
        <div className={styles.track}>
          <span className={styles.risk} style={{ left: 0, width: pct(dates.spring9of10) }} />
          <span className={styles.risk} style={{ left: pct(dates.autumn9of10), right: 0 }} />
          <span className={styles.window} style={{ left: pct(sow), width: `calc(${pct(sow + days)} - ${pct(sow)})` }} />
          <span className={styles.median} style={{ left: pct(dates.springMedian) }} />
          <span className={styles.median} style={{ left: pct(dates.autumnMedian) }} />
        </div>
        <div className={styles.ticks}>
          {ticks.map((tk) => (
            <span key={tk.d} style={{ left: pct(tk.d) }}>{tk.label}</span>
          ))}
        </div>
        <div className={styles.legend}>
          <span><i className={styles.keyRisk} />{t.legendRisk}</span>
          <span><i className={styles.keyWindow} />{t.legendWindow}</span>
          <span><i className={styles.keyMedian} />{t.legendMedian}</span>
        </div>
      </div>

      <p className={styles.line}>{t.spring(formatDoy(dates.springMedian, lang), formatDoy(dates.spring9of10, lang))}</p>
      <p className={styles.line}>{t.autumn(formatDoy(dates.autumnMedian, lang), formatDoy(dates.autumn9of10, lang))}</p>
      <p className={styles.source}>{t.datesSource(period)}</p>

      <div className={styles.controls}>
        <div className={styles.control}>
          <label htmlFor={`${id}-sow`}>
            {t.sowLabel}: <strong>{formatDoy(sow, lang)}</strong>
          </label>
          <input
            id={`${id}-sow`}
            type="range"
            min={SOW_MIN}
            max={SOW_MAX}
            step={1}
            value={sow}
            aria-valuetext={formatDoy(sow, lang)}
            onChange={(e) => onChange({ ...input, sow: Number(e.target.value) })}
          />
          <p className={styles.hint}>
            {input.sow !== null ? t.yours : clamped ? t.sowClamped(formatDoy(sow, lang)) : t.sowDefault}{" "}
            {input.sow !== null && (
              <button type="button" className={styles.reset} onClick={() => onChange({ ...input, sow: null })}>
                {t.reset}
              </button>
            )}
          </p>
        </div>
        <div className={styles.control}>
          <label htmlFor={`${id}-days`}>
            {t.daysLabel}: <strong>{days}</strong>
          </label>
          <input
            id={`${id}-days`}
            type="range"
            min={DAYS_MIN}
            max={DAYS_MAX}
            step={1}
            value={days}
            aria-valuetext={`${days} ${daysWord(lang, days)}`}
            onChange={(e) => onChange({ ...input, days: Number(e.target.value) })}
          />
          <p className={styles.hint}>
            {harvestDoy > 365 ? t.harvestLate : t.harvest(formatDoy(harvestDoy, lang))}. {input.days === null ? t.daysDefault(defaultDays.crop, defaultDays.days) : t.yours}{" "}
            {input.days !== null && (
              <button type="button" className={styles.reset} onClick={() => onChange({ ...input, days: null })}>
                {t.reset}
              </button>
            )}
          </p>
        </div>
      </div>

      <p className={styles.result} role="status">
        <strong className={styles.big}>{t.result(ok, rows.length)}</strong> {t.resultText(period)}
      </p>
      <p className={styles.limits}>{t.limitShort}</p>
      <p className={styles.source}>{t.source(period)}</p>
      <details className={styles.details}>
        <summary>{t.more}</summary>
        <p className={styles.yearsTitle}>{t.yearsTitle}</p>
        <dl className={styles.years}>
          <dt>{t.springYears} ({springYears.length})</dt>
          <dd>{springYears.length ? springYears.join(", ") : t.none}</dd>
          <dt>{t.autumnYears} ({autumnYears.length})</dt>
          <dd>{autumnYears.length ? autumnYears.join(", ") : t.none}</dd>
        </dl>
        {clamped && <p>{t.sowClampedMore(formatDoy(sow, lang))}</p>}
        <p>{t.legendMore}</p>
        <p>{t.limits(Math.round(cell.northSouth), Math.round(cell.eastWest))}</p>
        <p>{t.sourceMore(period)}</p>
      </details>
    </section>
  );
}
