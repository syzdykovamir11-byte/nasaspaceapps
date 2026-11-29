import type { MonthStrip as Strip } from "@/lib/indices/months";
import type { SeasonWindow } from "@/lib/indices/season";
import { copy, useLang } from "@/lib/i18n/lang";
import { monthNames } from "@/lib/i18n/format";
import styles from "./MonthStrip.module.css";

const T = copy(
  {
    caption: (a: number, b: number, n: number) => `A usual year here (NASA POWER, ${a}–${b}, ${n} years). Line on top: crop months.`,
    captionV: (a: number, b: number, n: number) => `A usual year here (NASA POWER, ${a}–${b}, ${n} years). Bold: crop months.`,
    measure: "Measure",
    growing: " (crops growing)",
    frost: "Frost",
    frostUnit: "years in 100",
    rain: "Rain",
    rainUnit: "usual, mm",
    month: "Month",
    frostCol: "Frost: years in 100",
    rainCol: "Rain: usual, mm",
    note: "Frost: in how many years of 100 this month had a day below 0\u00a0°C (T2M_MIN). Rain: usual monthly rain and snow, median over the years (PRECTOTCORR).",
  },
  {
    caption: (a: number, b: number, n: number) => `Обычный год здесь (NASA POWER, ${a}–${b}, ${n} лет). Линия сверху — месяцы роста посевов.`,
    captionV: (a: number, b: number, n: number) => `Обычный год здесь (NASA POWER, ${a}–${b}, ${n} лет). Жирным — месяцы роста посевов.`,
    measure: "Показатель",
    growing: " (растут посевы)",
    frost: "Заморозки",
    frostUnit: "лет из 100",
    rain: "Осадки",
    rainUnit: "обычно, мм",
    month: "Месяц",
    frostCol: "Заморозки: лет из 100",
    rainCol: "Осадки: обычно, мм",
    note: "Заморозки: в скольких годах из 100 в этом месяце был день ниже 0\u00a0°C (T2M_MIN). Осадки: обычная сумма дождя и снега за месяц, медиана по годам (PRECTOTCORR).",
  },
  {
    caption: (a: number, b: number, n: number) => `Мұндағы әдеттегі жыл (NASA POWER, ${a}–${b}, ${n} жыл). Үстіндегі сызық — егін өсетін айлар.`,
    captionV: (a: number, b: number, n: number) => `Мұндағы әдеттегі жыл (NASA POWER, ${a}–${b}, ${n} жыл). Қалың қаріппен — егін өсетін айлар.`,
    measure: "Көрсеткіш",
    growing: " (егін өсіп жатыр)",
    frost: "Үсік",
    frostUnit: "100 жылдан, жыл",
    rain: "Жауын-шашын",
    rainUnit: "әдетте, мм",
    month: "Ай",
    frostCol: "Үсік: 100 жылдан неше жыл",
    rainCol: "Жауын-шашын: әдетте, мм",
    note: "Үсік: 100 жылдың нешеуінде осы айда 0\u00a0°C-тан төмен күн болды (T2M_MIN). Жауын-шашын: айдағы жаңбыр мен қардың әдеттегі мөлшері, жылдар бойынша медиана (PRECTOTCORR).",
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
