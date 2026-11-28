import type { MonthStrip as Strip } from "@/lib/indices/months";
import type { SeasonWindow } from "@/lib/indices/season";
import { copy, useLang } from "@/lib/i18n/lang";
import { monthNames } from "@/lib/i18n/format";
import styles from "./MonthStrip.module.css";

const T = copy(
  {
    caption: (a: number, b: number, n: number) => `A usual year here (NASA POWER, ${a}–${b}, ${n} years). Months when crops grow are marked with a line on top.`,
    captionV: (a: number, b: number, n: number) => `A usual year here (NASA POWER, ${a}–${b}, ${n} years). Months when crops grow are in bold.`,
    measure: "Measure",
    growing: " (crops growing)",
    frost: "Frost",
    frostUnit: "in how many years of 100, %",
    rain: "Rain",
    rainUnit: "usual for the month, mm",
    month: "Month",
    frostCol: "Frost: in how many years of 100, %",
    rainCol: "Rain: usual for the month, mm",
    note: "Frost: in how many years out of 100 this month had at least one day when the air fell below 0\u00a0°C (daily minimum, T2M_MIN). Rain: the usual monthly total of rain and snow, as the median over the years (PRECTOTCORR).",
  },
  {
    caption: (a: number, b: number, n: number) => `Обычный год здесь (NASA POWER, ${a}–${b}, ${n} лет). Месяцы, когда растут посевы, отмечены линией сверху.`,
    captionV: (a: number, b: number, n: number) => `Обычный год здесь (NASA POWER, ${a}–${b}, ${n} лет). Месяцы, когда растут посевы, выделены жирным.`,
    measure: "Показатель",
    growing: " (растут посевы)",
    frost: "Заморозки",
    frostUnit: "в скольких годах из 100 были, %",
    rain: "Осадки",
    rainUnit: "обычно за месяц, мм",
    month: "Месяц",
    frostCol: "Заморозки: в скольких годах из 100 были, %",
    rainCol: "Осадки: обычно за месяц, мм",
    note: "Заморозки: в скольких годах из 100 в этом месяце был хотя бы один день, когда воздух опускался ниже 0\u00a0°C (суточный минимум, T2M_MIN). Осадки: обычная сумма дождя и снега за месяц — медиана по годам (PRECTOTCORR).",
  },
);

/** Typical year as a 12-column table. The numbers carry the meaning; the tint only helps scanning. */
export function MonthStrip({ strip, window }: { strip: Strip; window: SeasonWindow }) {
  const lang = useLang();
  const t = T[lang];
  const MONTHS = monthNames(lang);
  const inSeason = (m: number) => m >= window.startMonth && m <= window.endMonth;
  const maxRain = Math.max(1, ...strip.months.map((m) => m.medianPrecipMm));
  return (
    <div className={styles.wrap}>
      <table className={`${styles.table} ${styles.horizontal}`}>
        <caption className={styles.caption}>
          {t.caption(strip.firstYear, strip.lastYear, strip.years)}
        </caption>
        <thead>
          <tr>
            <th scope="col" className={styles.rowHead}>
              <span className="sr-only">{t.measure}</span>
            </th>
            {strip.months.map((m) => (
              <th key={m.month} scope="col" className={inSeason(m.month) ? styles.season : undefined}>
                {MONTHS[m.month - 1]}
                {inSeason(m.month) && <span className="sr-only">{t.growing}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={styles.rowHead}>
              {t.frost}<span className={styles.unit}>{t.frostUnit}</span>
            </th>
            {strip.months.map((m) => {
              const pct = Math.round(m.frostShare * 100);
              return (
                <td key={m.month} style={{ "--tint": `${pct}%` } as React.CSSProperties} className={styles.frost}>
                  {pct}
                </td>
              );
            })}
          </tr>
          <tr>
            <th scope="row" className={styles.rowHead}>
              {t.rain}<span className={styles.unit}>{t.rainUnit}</span>
            </th>
            {strip.months.map((m) => (
              <td
                key={m.month}
                style={{ "--tint": `${Math.round((m.medianPrecipMm / maxRain) * 100)}%` } as React.CSSProperties}
                className={styles.rain}
              >
                {Math.round(m.medianPrecipMm)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {/* Narrow screens: the same numbers as a vertical table. Only one of the two tables is displayed. */}
      <table className={styles.vertical}>
        <caption className={styles.caption}>
          {t.captionV(strip.firstYear, strip.lastYear, strip.years)}
        </caption>
        <thead>
          <tr>
            <th scope="col">{t.month}</th>
            <th scope="col">{t.frostCol}</th>
            <th scope="col">{t.rainCol}</th>
          </tr>
        </thead>
        <tbody>
          {strip.months.map((m) => {
            const pct = Math.round(m.frostShare * 100);
            return (
              <tr key={m.month} className={inSeason(m.month) ? styles.seasonRow : undefined}>
                <th scope="row">
                  {MONTHS[m.month - 1]}
                  {inSeason(m.month) && <span className="sr-only">{t.growing}</span>}
                </th>
                <td style={{ "--tint": `${pct}%` } as React.CSSProperties} className={styles.frost}>
                  {pct}
                </td>
                <td
                  style={{ "--tint": `${Math.round((m.medianPrecipMm / maxRain) * 100)}%` } as React.CSSProperties}
                  className={styles.rain}
                >
                  {Math.round(m.medianPrecipMm)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={styles.note}>
        {t.note}
      </p>
    </div>
  );
}
