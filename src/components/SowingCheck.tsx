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
    lead: "Pick a sowing date and how many days your crop needs. See in how many past years there was no frost in between.",
    spring: (med: string, p9: string) => `Last spring frost: usually by ${med}; in 9 of 10 years by ${p9}.`,
    autumn: (med: string, p9: string) => `First autumn frost: usually after ${med}; in 9 of 10 years after ${p9}.`,
    sowLabel: "Sowing date",
    daysLabel: "Days from sowing to harvest",
    harvest: (d: string) => `Harvest about ${d}`,
    harvestLate: "Harvest would fall after 31 Dec",
    sowDefault: "Starts the day after the 9-in-10 last spring frost.",
    sowClamped: (d: string) => `Starts at ${d}, the nearest date the slider allows to the day after the 9-in-10 last spring frost.`,
    daysDefault: (crop: string, n: number) => `Starts at ${n} ${daysWord("en", n)}: the shortest FAO value for ${crop}.`,
    yours: "Your value.",
    reset: "Reset",
    result: (ok: number, total: number) => `${ok} of ${total} ${yearsOf("en", total)}`,
    resultText: (period: string) => `had no frost between this sowing date and harvest here (${period}).`,
    springYears: "Frost on or after sowing",
    autumnYears: "Frost before harvest",
    none: "none",
    legendRisk: "Frost possible",
    legendWindow: "Sowing to harvest",
    legendMedian: "Usual date",
    limits: (ns: number, ew: number) =>
      `Frost here means the 2 m air temperature below 0 °C, averaged over about ${ns} × ${ew} km (NASA POWER), not measured at your field. Many crops survive a light frost. This counts past years; it is not a forecast or a yield estimate.`,
    source: (period: string) => `NASA POWER T2M_MIN, daily, ${period}.`,
    noData: "There are not enough complete years in the data for this place to check frost dates.",
  },
  {
    title: "Когда сеять",
    lead: "Выберите дату посева и сколько дней нужно культуре. Видно, в скольких прошлых годах между ними не было заморозков.",
    spring: (med: string, p9: string) => `Последний весенний заморозок: обычно до ${med}; в 9 годах из 10 — до ${p9}.`,
    autumn: (med: string, p9: string) => `Первый осенний заморозок: обычно после ${med}; в 9 годах из 10 — после ${p9}.`,
    sowLabel: "Дата посева",
    daysLabel: "Дней от посева до уборки",
    harvest: (d: string) => `Уборка примерно ${d}`,
    harvestLate: "Уборка пришлась бы позже 31 декабря",
    sowDefault: "Сначала стоит день после последнего весеннего заморозка «9 лет из 10».",
    sowClamped: (d: string) => `Сначала стоит ${d}: ближайшая к дню после заморозка «9 лет из 10» дата, которую позволяет ползунок.`,
    daysDefault: (crop: string, n: number) => `Сначала стоит ${n} ${daysWord("ru", n)}: самое короткое значение FAO для культуры «${crop}».`,
    yours: "Ваше значение.",
    reset: "Сбросить",
    result: (ok: number, total: number) => `${ok} из ${total} ${plural("ru", total, ["года", "лет", "лет"])}`,
    resultText: (period: string) => `между этой датой посева и уборкой здесь не было заморозков (${period}).`,
    springYears: "Заморозок в день посева или позже",
    autumnYears: "Заморозок до уборки",
    none: "нет",
    legendRisk: "Возможен заморозок",
    legendWindow: "От посева до уборки",
    legendMedian: "Обычная дата",
    limits: (ns: number, ew: number) =>
      `Заморозок здесь — температура воздуха на высоте 2 м ниже 0 °C, средняя по округе примерно ${ns} × ${ew} км (NASA POWER), а не замер на вашем поле. Многие культуры переносят лёгкий заморозок. Это подсчёт прошлых лет, а не прогноз и не оценка урожая.`,
    source: (period: string) => `NASA POWER T2M_MIN, по дням, ${period}.`,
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
      <dl className={styles.years}>
        <dt>{t.springYears} ({springYears.length})</dt>
        <dd>{springYears.length ? springYears.join(", ") : t.none}</dd>
        <dt>{t.autumnYears} ({autumnYears.length})</dt>
        <dd>{autumnYears.length ? autumnYears.join(", ") : t.none}</dd>
      </dl>
      <p className={styles.limits}>{t.limits(Math.round(cell.northSouth), Math.round(cell.eastWest))}</p>
      <p className={styles.source}>{t.source(period)}</p>
    </section>
  );
}
