"use client";

import { useMemo } from "react";
import type { FrostFreeYear } from "@/lib/crops/frost";
import { formatDoy } from "@/lib/crops/frostDates";
import { buildOptions, type RotationOption } from "@/lib/crops/rotation";
import { CROP_BY_ID } from "@/lib/crops/crops";
import { formatWindow } from "@/lib/indices/format";
import type { SeasonSummary } from "@/lib/indices/threats";
import { cellSizeKm } from "@/lib/power/grid";
import type { PowerSeries } from "@/lib/power/types";
import { copy, useLang } from "@/lib/i18n/lang";
import { cropName, fullDate, OPTION_TITLE, placeLabel, yearsRu } from "@/lib/i18n/format";
import { LEVEL_PHRASE, LEVEL_WORD, seasonHeadline, threatCompareText, threatTitle, threatValueText } from "./ThreatCard";
import type { RotationInput } from "./RotationSection";
import { resolveSowing, type SowingInput } from "./SowingCheck";
import styles from "./PrintSheet.module.css";

const T = copy(
  {
    title: "Field Tracker: notes for your agronomist",
    place: (name: string, lat: number, lon: number) =>
      `${name}, ${Math.abs(lat).toFixed(2)}° ${lat < 0 ? "S" : "N"} ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? "W" : "E"}`,
    afterYear: "after 31 Dec",
    about: (d: string) => `about ${d}`,
    printed: (d: string, through: string) => `Printed ${d}. Weather data through ${through}.`,
    area: (ns: number, ew: number) => `Weather is the average over about ${ns} × ${ew} km around this point (NASA POWER grid cell), not this field alone.`,
    season: (win: string, year: number) => `Season ${win} ${year}`,
    colRow: "What",
    colValue: "This season",
    colLevel: "Compared with this place since 1981",
    sowTitle: "When to sow",
    spring: (med: string, p9: string) => `Last spring frost: usually by ${med}; in 9 of 10 years by ${p9}.`,
    autumn: (med: string, p9: string) => `First autumn frost: usually after ${med}; in 9 of 10 years after ${p9}.`,
    sowResult: (sow: string, days: number, harvest: string, ok: number, total: number, period: string) =>
      `Sowing ${sow}, ${days} days to harvest (${harvest}): no frost in between in ${ok} of ${total} years (${period}).`,
    rotTitle: "Crop rotations compared",
    fits: (n: number | null, total: number, atMost: boolean) =>
      n === null ? "Enough days between frosts: not known" : `Enough days between frosts for every crop: ${atMost ? "up to " : ""}${n} of ${total} years`,
    water: { less: "Needs less water than now", "about the same": "About the same water as now", more: "Needs more water than now", unknown: "Water need: not known" },
    n: (yes: boolean): string => (yes ? "Adds nitrogen to soil (legume)" : "Adds no nitrogen"),
    askTitle: "Questions to ask",
    asks: [
      "Is 0 °C the right frost limit for these crops and varieties? Many crops survive a light frost.",
      "How many days from sowing to harvest do your varieties need here?",
      "Which sowing dates and varieties fit this farm and its soil?",
      "Is there a market and a fair price for these crops nearby?",
    ],
    limitsTitle: "What this tool does not know",
    limits: [
      "Your field itself: no soil test, no yield, no pests, no prices.",
      "Weather is a model estimate (NASA POWER, MERRA-2) over a wide area, not a station in your field.",
      "“Unusual” means unusual for this place, not that crops were damaged.",
      "Past years are counted; nothing here is a forecast.",
    ],
    sourcesTitle: "Sources",
    sources: [
      "NASA POWER Daily API: T2M_MIN, PRECTOTCORR, GWETROOT (power.larc.nasa.gov).",
      "FAO Crop Water Information: total growing period and water need (guide values).",
      "Government of Saskatchewan: nitrogen fixation by pulse crops.",
    ],
    link: "Open this view again:",
  },
  {
    title: "Field Tracker: записка для агронома",
    place: (name: string, lat: number, lon: number) =>
      `${name}, ${Math.abs(lat).toFixed(2).replace(".", ",")}° ${lat < 0 ? "ю. ш." : "с. ш."} ${Math.abs(lon).toFixed(2).replace(".", ",")}° ${lon < 0 ? "з. д." : "в. д."}`,
    afterYear: "позже 31 декабря",
    about: (d: string) => `примерно ${d}`,
    printed: (d: string, through: string) => `Распечатано ${d}. Данные о погоде по ${through}.`,
    area: (ns: number, ew: number) => `Погода — среднее по округе примерно ${ns} × ${ew} км вокруг точки (ячейка сетки NASA POWER), а не только это поле.`,
    season: (win: string, year: number) => `Сезон ${win} ${year}`,
    colRow: "Что",
    colValue: "Этот сезон",
    colLevel: "По сравнению с этим местом с 1981 года",
    sowTitle: "Когда сеять",
    spring: (med: string, p9: string) => `Последний весенний заморозок: обычно до ${med}; в 9 годах из 10 — до ${p9}.`,
    autumn: (med: string, p9: string) => `Первый осенний заморозок: обычно после ${med}; в 9 годах из 10 — после ${p9}.`,
    sowResult: (sow: string, days: number, harvest: string, ok: number, total: number, period: string) =>
      `Посев ${sow}, ${days} дн. до уборки (${harvest}): без заморозков между ними в ${ok} из ${total} ${yearsRu(total)} (${period}).`,
    rotTitle: "Сравнение севооборотов",
    fits: (n: number | null, total: number, atMost: boolean) =>
      n === null ? "Хватает дней между заморозками: неизвестно" : `Хватает дней между заморозками для всех культур: ${atMost ? "не больше чем в " : "в "}${n} из ${total} ${yearsRu(total)}`,
    water: { less: "Нужно меньше воды, чем сейчас", "about the same": "Примерно столько же воды", more: "Нужно больше воды, чем сейчас", unknown: "Потребность в воде: неизвестно" },
    n: (yes: boolean) => (yes ? "Добавляет азот в почву (бобовая)" : "Не добавляет азот"),
    askTitle: "Что спросить",
    asks: [
      "Подходит ли 0 °C как граница заморозка для этих культур и сортов? Многие культуры переносят лёгкий заморозок.",
      "Сколько дней от посева до уборки нужно вашим сортам здесь?",
      "Какие сроки сева и сорта подходят этому хозяйству и его почве?",
      "Есть ли рядом рынок и справедливая цена на эти культуры?",
    ],
    limitsTitle: "Чего этот инструмент не знает",
    limits: [
      "Самого вашего поля: нет анализа почвы, урожайности, вредителей, цен.",
      "Погода — модельная оценка (NASA POWER, MERRA-2) по большой территории, а не метеостанция на вашем поле.",
      "«Необычно» значит необычно для этого места, а не что посевы пострадали.",
      "Считаются прошлые годы; здесь нет прогноза.",
    ],
    sourcesTitle: "Источники",
    sources: [
      "NASA POWER Daily API: T2M_MIN, PRECTOTCORR, GWETROOT (power.larc.nasa.gov).",
      "FAO Crop Water Information: длительность вегетации и потребность в воде (справочные значения).",
      "Правительство Саскачевана: фиксация азота зернобобовыми.",
    ],
    link: "Открыть этот вид снова:",
  },
);

interface Props {
  series: PowerSeries;
  summary: SeasonSummary;
  ffy: FrostFreeYear[];
  sowing: SowingInput;
  defaultDays: number;
  rotation: RotationInput;
  /** Address that reopens this view (same as "Copy link"). */
  url: string;
}

/** One printable page for the agronomist. Hidden on screen, the only thing shown when printing. */
export function PrintSheet({ series, summary, ffy, sowing, defaultDays, rotation, url }: Props) {
  const lang = useLang();
  const t = T[lang];
  const sow = useMemo(() => resolveSowing(ffy, sowing, defaultDays), [ffy, sowing, defaultDays]);
  const chosenKey = rotation.years.every((y) => y !== null) ? rotation.years.join(",") : null;
  const options: RotationOption[] | null = useMemo(
    () => (chosenKey && ffy.length ? buildOptions(chosenKey.split(","), rotation.priority, ffy, rotation.days) : null),
    [chosenKey, rotation.priority, rotation.days, ffy],
  );
  const period = ffy.length ? `${ffy[0]!.year}–${ffy[ffy.length - 1]!.year}` : "";
  const cell = cellSizeKm(series.lat);
  // The farmer's local calendar date (toISOString would give the UTC date, a day off around midnight in Kazakhstan).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return (
    <div className={`${styles.sheet} print-only`}>
      <h1>{t.title}</h1>
      <p>
        <strong>{t.place(placeLabel(lang, series.id, series.label), series.lat, series.lon)}</strong>
        <br />
        {t.printed(fullDate(lang, today), fullDate(lang, series.end))} {t.area(Math.round(cell.northSouth), Math.round(cell.eastWest))}
      </p>

      <h2>{t.season(formatWindow(summary.window, lang), summary.year)}</h2>
      <p>{seasonHeadline(lang, summary.threats)}</p>
      <table>
        <thead>
          <tr>
            <th>{t.colRow}</th>
            <th>{t.colValue}</th>
            <th>{t.colLevel}</th>
          </tr>
        </thead>
        <tbody>
          {summary.threats.map((th) => (
            <tr key={th.id}>
              <td>{threatTitle(lang, th.id)}</td>
              <td>{threatValueText(lang, th)}</td>
              <td>
                <strong>{LEVEL_WORD[lang][th.ranking.level]}</strong>: {LEVEL_PHRASE[lang][th.ranking.level]}. {threatCompareText(lang, th, summary)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {sow && (
        <>
          <h2>{t.sowTitle}</h2>
          <p>
            {t.spring(formatDoy(sow.dates.springMedian, lang), formatDoy(sow.dates.spring9of10, lang))}
            <br />
            {t.autumn(formatDoy(sow.dates.autumnMedian, lang), formatDoy(sow.dates.autumn9of10, lang))}
            <br />
            {t.sowResult(formatDoy(sow.sow, lang), sow.days, sow.sow + sow.days > 365 ? t.afterYear : t.about(formatDoy(sow.sow + sow.days, lang)), sow.ok, sow.rows.length, period)}
          </p>
        </>
      )}

      {options && (
        <>
          <h2>{t.rotTitle}</h2>
          <ol>
            {options.map((o) => {
              // Same rule as the chips on screen: the crop that fits in the fewest years; "up to" when a crop has no days.
              const crops = o.evaluation.fits.filter((f) => f.crop.group !== "fallow");
              const known = crops.filter((f) => f.fitsYears !== null).map((f) => f.fitsYears!);
              const worst = known.length ? Math.min(...known) : null;
              return (
                <li key={o.kind}>
                  <strong>{OPTION_TITLE[lang][o.kind]}</strong>: {o.cropIds.map((id) => cropName(lang, CROP_BY_ID[id]!)).join(" → ")}
                  <br />
                  {t.fits(worst, ffy.length, known.length < crops.length)} · {o.kind === "current" ? "" : `${t.water[o.water]} · `}
                  {t.n(o.evaluation.legumes.length > 0)}
                </li>
              );
            })}
          </ol>
        </>
      )}

      <h2>{t.askTitle}</h2>
      <ul>
        {t.asks.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>

      <h2>{t.limitsTitle}</h2>
      <ul>
        {t.limits.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>

      <h2>{t.sourcesTitle}</h2>
      <ul>
        {t.sources.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      {url && (
        <p className={styles.link}>
          {t.link} {url}
        </p>
      )}
    </div>
  );
}
