"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLon } from "@/lib/map/geo";
import { GIBS_LAYERS, MID_SEASON, NDVI_STOPS, type ViewMode } from "@/lib/map/gibs";
import { copy, useLang } from "@/lib/i18n/lang";
import { dayMonth, fullDate, LOCALE, type Lang } from "@/lib/i18n/format";
import { formatWindow } from "@/lib/indices/format";
import { DEFAULT_SEASON } from "@/lib/indices/season";
import styles from "./MapTools.module.css";

const T = copy(
  {
    modes: { map: "Map", satellite: "Satellite", ndvi: "Plant greenness" } as Record<ViewMode, string>,
    mapView: "Map view",
    imageOf: (date: string) => `Image of ${date} · NASA GIBS`,
    // The GIBS layer is an 8-day composite; gibs.ts does not say whether the date starts or ends the 8 days.
    composite: " · from 8 days of passes",
    midSeason: "Mid-July: fields are growing.",
    winter: "Fields are usually bare or snowy now.",
    showSummer: (day: string) => `Show ${day} image`,
    unavailable: (y: number) => `No images for ${y}. Showing the latest year.`,
    about: "About this image",
    aboutText: (title: string, m: number) =>
      `${title}, NASA GIBS. One dot ≈ ${m} m on the ground here (zoom 9). Clouds and snow can look like bare soil.`,
    seams: " Passes are stitched together, so seams can show.",
    hls: (date: string) =>
      ` Zoomed in (level 10+), sharper NASA HLS images (Landsat 8/9, Sentinel-2, 30 m) from days near ${date} lie on top, nearest day uppermost. Each day covers only part of the area and may be cloudy.`,
    loadError: "Some images did not load. Needs internet.",
    legendLow: "Bare or dry ground",
    legendHigh: "Dense green plants",
    ndviNote:
      "Greenness is the NDVI index (no unit): 0.1 (bare or sparse) to 1.0 (dense green). Colours: GIBS MODIS NDVI map. Below 0 (e.g. water) is clear. Cloud and snow also give low values.",
    bothNumbers: "Enter two numbers, e.g. 53.2 and 63.6.",
    outside: (a: number, b: number, c: number, d: number) => `Point must be within ${a}–${b}° N, ${c}–${d}° E.`,
    steps: ["Zoom in (+) to your field.", "Tap its corners in order (3 or more).", "Press “Finish field”."],
    drawField: "Draw my field",
    tapCorners: (n: number) => `Tap the corners in order. Corners: ${n}${n < 3 ? " (need 3)" : ""}.`,
    zoomFirst: "Zoom in to set corners (+, wheel or two fingers).",
    onMap: "Finish field, Undo, Cancel: on the map.",
    finishField: "Finish field",
    undoCorner: "Undo corner",
    cancelDrawing: "Cancel",
    yourField: "Your field",
    ha: "ha",
    centre: "Field centre",
    centreNote: "Weather is for this point.",
    ns: "N",
    ew: "E",
    loading: "Loading NASA weather…",
    check: "Check field",
    clear: "Clear",
    whereWeather: "Where weather comes from",
    whereWeatherText: (win: string) =>
      `NASA POWER: average over tens of km around the field, not your field alone. Needs internet; offline only the 4 listed towns work. Season (${win}) and the 15 July spring/autumn frost split are set for northern Kazakhstan; elsewhere, check them.`,
    enterCoords: "Enter coordinates",
    lat: "Latitude (° N)",
    lon: "Longitude (° E)",
    usePoint: "Use point",
  },
  {
    modes: { map: "Карта", satellite: "Спутник", ndvi: "Зелень растений" } as Record<ViewMode, string>,
    mapView: "Вид карты",
    imageOf: (date: string) => `Снимок от ${date} · NASA GIBS`,
    composite: " · сборка за 8 дней",
    midSeason: "Середина июля: поля растут.",
    winter: "Сейчас поля обычно голые или под снегом.",
    showSummer: (day: string) => `Показать снимок за ${day}`,
    unavailable: (y: number) => `Снимков за ${y} год нет. Показан последний год.`,
    about: "О снимке",
    aboutText: (title: string, m: number) =>
      `${title}, NASA GIBS. Одна точка ≈ ${m} м на местности (масштаб 9). Облака и снег могут выглядеть как голая почва.`,
    seams: " Снимок сшит из нескольких пролётов, могут быть видны швы.",
    hls: (date: string) =>
      ` При приближении (уровень 10+) сверху лежат более чёткие снимки NASA HLS (Landsat 8/9, Sentinel-2, 30 м) за дни около ${date}, ближайший день сверху. Каждый день покрывает часть территории и бывает облачным.`,
    loadError: "Часть снимков не загрузилась. Нужен интернет.",
    legendLow: "Голая или сухая земля",
    legendHigh: "Густая зелень",
    ndviNote:
      "Зелень — это индекс NDVI (без единиц): от 0,1 (голая земля, редкие растения) до 1,0 (густая зелень). Цвета: шкала GIBS MODIS NDVI. Ниже 0 (например, вода) — прозрачно. Облака и снег тоже дают низкие значения.",
    bothNumbers: "Введите два числа, например 53,2 и 63,6.",
    outside: (a: number, b: number, c: number, d: number) => `Точка должна быть в пределах ${a}–${b}° с. ш., ${c}–${d}° в. д.`,
    steps: ["Приблизьте карту (+) до своего поля.", "Отметьте углы поля по кругу (минимум 3).", "Нажмите «Готово»."],
    drawField: "Нарисовать поле",
    tapCorners: (n: number) => `Отмечайте углы по кругу. Углов: ${n}${n < 3 ? " (нужно 3)" : ""}.`,
    zoomFirst: "Приблизьте карту, чтобы ставить углы (+, колесо или два пальца).",
    onMap: "«Готово», «Отменить», «Выйти» — на карте.",
    finishField: "Готово",
    undoCorner: "Отменить угол",
    cancelDrawing: "Выйти",
    yourField: "Ваше поле",
    ha: "га",
    centre: "Центр поля",
    centreNote: "Погода — для этой точки.",
    ns: "с. ш.",
    ew: "в. д.",
    loading: "Загрузка погоды NASA…",
    check: "Проверить поле",
    clear: "Очистить",
    whereWeather: "Откуда погода",
    whereWeatherText: (win: string) =>
      `NASA POWER: среднее по округе в десятки км, а не только по вашему полю. Нужен интернет; без него — только 4 города из списка. Сезон (${win}) и граница весенних и осенних заморозков 15 июля заданы для севера Казахстана; в других местах проверьте их.`,
    enterCoords: "Ввести координаты",
    lat: "Широта (° с. ш.)",
    lon: "Долгота (° в. д.)",
    usePoint: "Выбрать точку",
  },
  {
    modes: { map: "Карта", satellite: "Спутник", ndvi: "Өсімдік жасылдығы" } as Record<ViewMode, string>,
    mapView: "Карта көрінісі",
    imageOf: (date: string) => `Сурет: ${date} · NASA GIBS`,
    composite: " · 8 күндік жиынтық",
    midSeason: "Шілденің ортасы: алқаптар өсіп жатыр.",
    winter: "Қазір алқаптар әдетте жалаңаш немесе қар астында.",
    showSummer: (day: string) => `${day} суретін көрсету`,
    unavailable: (y: number) => `${y} жылғы суреттер жоқ. Соңғы жыл көрсетілді.`,
    about: "Сурет туралы",
    aboutText: (title: string, m: number) =>
      `${title}, NASA GIBS. Бір нүкте ≈ жердегі ${m} м (9-масштаб). Бұлт пен қар жалаңаш топырақ сияқты көрінуі мүмкін.`,
    seams: " Сурет бірнеше өтуден құралған, жіктері көрінуі мүмкін.",
    hls: (date: string) =>
      ` Жақындатқанда (10+ деңгей) үстінен ${date} маңындағы күндердің айқынырақ NASA HLS суреттері (Landsat 8/9, Sentinel-2, 30 м) түседі, ең жақын күн үстінде. Әр күн аумақтың бір бөлігін ғана қамтиды және бұлтты болуы мүмкін.`,
    loadError: "Суреттердің бір бөлігі жүктелмеді. Интернет керек.",
    legendLow: "Жалаңаш немесе құрғақ жер",
    legendHigh: "Қалың жасыл",
    ndviNote:
      "Жасылдық — NDVI индексі (бірліксіз): 0,1-ден (жалаңаш жер, сирек өсімдік) 1,0-ге дейін (қалың жасыл). Түстер: GIBS MODIS NDVI шкаласы. 0-ден төмен (мысалы, су) — мөлдір. Бұлт пен қар да төмен мән береді.",
    bothNumbers: "Екі сан енгізіңіз, мысалы 53,2 және 63,6.",
    outside: (a: number, b: number, c: number, d: number) => `Нүкте ${a}–${b}° с. е., ${c}–${d}° ш. б. шегінде болуы керек.`,
    steps: ["Картаны (+) алқабыңызға дейін жақындатыңыз.", "Алқаптың бұрыштарын айналдыра белгілеңіз (кемінде 3).", "«Дайын» түймесін басыңыз."],
    drawField: "Алқапты сызу",
    tapCorners: (n: number) => `Бұрыштарды айналдыра белгілеңіз. Бұрыштар: ${n}${n < 3 ? " (3 керек)" : ""}.`,
    zoomFirst: "Бұрыш қою үшін картаны жақындатыңыз (+, дөңгелек немесе екі саусақ).",
    onMap: "«Дайын», «Болдырмау», «Шығу» — картада.",
    finishField: "Дайын",
    undoCorner: "Бұрышты болдырмау",
    cancelDrawing: "Шығу",
    yourField: "Сіздің алқабыңыз",
    ha: "га",
    centre: "Алқап ортасы",
    centreNote: "Ауа райы — осы нүкте үшін.",
    ns: "с. е.",
    ew: "ш. б.",
    loading: "NASA ауа райы жүктеліп жатыр…",
    check: "Алқапты тексеру",
    clear: "Тазарту",
    whereWeather: "Ауа райы қайдан",
    whereWeatherText: (win: string) =>
      `NASA POWER: ондаған км аумақтың орташасы, тек сіздің алқабыңыз емес. Интернет керек; онсыз — тек тізімдегі 4 қала. Егіс маусымы (${win}) және көктемгі мен күзгі үсіктердің 15 шілдедегі шекарасы Қазақстанның солтүстігі үшін берілген; басқа жерлерде оларды тексеріңіз.`,
    enterCoords: "Координаттарды енгізу",
    lat: "Ендік (° с. е.)",
    lon: "Бойлық (° ш. б.)",
    usePoint: "Нүктені таңдау",
  },
);

const MODE_IDS: ViewMode[] = ["map", "satellite", "ndvi"];

/** Map / Satellite / NDVI switch. Sits above the map; the imagery comes from NASA GIBS. */
export function ViewSwitch({ mode, onChange }: { mode: ViewMode; onChange: (m: ViewMode) => void }) {
  const t = T[useLang()];
  return (
    <div className={styles.switch} role="group" aria-label={t.mapView}>
      {MODE_IDS.map((id) => (
        <button key={id} type="button" aria-pressed={mode === id} className={styles.switchButton} onClick={() => onChange(id)}>
          {t.modes[id]}
        </button>
      ))}
    </div>
  );
}


/** Web Mercator ground resolution at GIBS zoom level 9 (256 px tiles): 156543.03 m / 2^9 × cos(latitude). */
const metresPerPixelZ9 = (lat: number) => (156543.03 / 512) * Math.cos((lat * Math.PI) / 180);

/** Position of an NDVI value on the legend ramp, which runs from the first to the last stop. */
const NDVI_MIN = NDVI_STOPS[0]!.value;
const NDVI_MAX = NDVI_STOPS[NDVI_STOPS.length - 1]!.value;
const rampPct = (v: number) => ((v - NDVI_MIN) / (NDVI_MAX - NDVI_MIN)) * 100;

/** "15 July" / "15 июля": the mid-season imagery day (MID_SEASON), without a year. */
function midSeasonDay(lang: Lang): string {
  const [m, d] = MID_SEASON.split("-").map(Number);
  const date = new Date(Date.UTC(2001, m! - 1, d!));
  // dayMonth writes Kazakh months itself; English and Russian use the full month name here.
  return lang === "kk" ? dayMonth(lang, date) : new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", timeZone: "UTC" }).format(date);
}

/** Months (1-12) when fields in northern Kazakhstan are usually bare or under snow: November to March. */
const WINTER_MONTHS = new Set([11, 12, 1, 2, 3]);

/** What the imagery is, its date, its resolution, and the NDVI colour scale. */
export function ImageryNote({
  mode,
  date,
  fellBack,
  seasonYear,
  lat,
  error,
  onShowSummer,
}: {
  mode: ViewMode;
  date: string;
  fellBack: boolean;
  seasonYear: number;
  lat: number;
  error: boolean;
  /** Optional: switches the imagery to the mid-season (15 July) image. Shown as a button in winter. */
  onShowSummer?: () => void;
}) {
  const lang = useLang();
  const t = T[lang];
  const captionRef = useRef<HTMLParagraphElement>(null);
  if (mode === "map") return null;
  const layer = GIBS_LAYERS[mode];
  // Past seasons and fall-backs use the mid-season date; the newest image can be any day.
  const midSeason = fellBack || date.slice(5) === MID_SEASON;
  const winter = WINTER_MONTHS.has(Number(date.slice(5, 7)));
  const shownDate = fullDate(lang, date);
  return (
    <div className={styles.note}>
      <p ref={captionRef} tabIndex={-1} aria-live="polite">
        {t.imageOf(shownDate)}
        {mode === "ndvi" && t.composite}
        {midSeason && <> {t.midSeason}</>}
      </p>
      {fellBack && <p>{t.unavailable(seasonYear)}</p>}
      {winter && (
        <div className={styles.winter}>
          <p>{t.winter}</p>
          {onShowSummer && (
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                onShowSummer();
                // The button disappears with the winter note: keep focus on the caption, which now names the July image.
                requestAnimationFrame(() => captionRef.current?.focus());
              }}
            >
              {t.showSummer(midSeasonDay(lang))}
            </button>
          )}
        </div>
      )}
      <p role="status" className={styles.error}>
        {error ? t.loadError : ""}
      </p>
      {mode === "ndvi" && (
        <div className={styles.legend}>
          <div
            className={styles.ramp}
            aria-hidden="true"
            style={{ background: `linear-gradient(to right, ${NDVI_STOPS.map((s) => `rgb(${s.rgb}) ${rampPct(s.value)}%`).join(", ")})` }}
          />
          <div className={styles.ends}>
            <span>{t.legendLow}</span>
            <span>{t.legendHigh}</span>
          </div>
        </div>
      )}
      <details className={styles.more}>
        <summary>{t.about}</summary>
        <p>
          {t.aboutText(layer.title, Math.round(metresPerPixelZ9(lat)))}
          {t.seams}
          {mode === "satellite" && t.hls(shownDate)}
        </p>
        {mode === "ndvi" && <p>{t.ndviNote}</p>}
      </details>
    </div>
  );
}

/** Region the map allows; a typed point must be inside it. */
const LAT_RANGE: [number, number] = [40, 64];
const LON_RANGE: [number, number] = [40, 95];

/** Accepts "53.2" and "53,2" (comma decimals are common in Kazakhstan and Russia). */
const parseCoord = (s: string) => (s.trim() === "" ? NaN : Number(s.trim().replace(",", ".")));

/** Draw a field by tapping corners, or type a point. Both lead to "Check field". */
export function FieldTools({
  drawing,
  draftCount,
  zoomOk,
  drawError,
  field,
  onStart,
  onFinish,
  onUndo,
  onCancel,
  onClear,
  onCheck,
  onTypedPoint,
  checking,
  checked = false,
  highlightDraw = true,
}: {
  drawing: boolean;
  draftCount: number;
  zoomOk: boolean;
  drawError: string | null;
  field: { areaHa: number | null; center: LatLon; name?: string } | null;
  onStart: () => void;
  onFinish: () => void;
  onUndo: () => void;
  onCancel: () => void;
  onClear: () => void;
  onCheck: () => void;
  onTypedPoint: (p: LatLon) => void;
  checking: boolean;
  /** True once this field's result is on screen: the check button then stops being the next step. */
  checked?: boolean;
  /** Green "next step" look on Draw only while the farmer has not picked a place yet (or sees the example). */
  highlightDraw?: boolean;
}) {
  const lang = useLang();
  const t = T[lang];
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [typedError, setTypedError] = useState<string | null>(null);

  // Keep keyboard focus on the step in view when buttons replace each other.
  const startRef = useRef<HTMLButtonElement>(null);
  const instructionRef = useRef<HTMLParagraphElement>(null);
  const fieldRef = useRef<HTMLParagraphElement>(null);
  const step = drawing ? "drawing" : field ? "field" : "start";
  const prevStep = useRef(step);
  useEffect(() => {
    if (prevStep.current === step) return;
    prevStep.current = step;
    const target = step === "drawing" ? instructionRef.current : step === "field" ? fieldRef.current : startRef.current;
    target?.focus();
  }, [step]);

  const submitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const a = parseCoord(lat);
    const b = parseCoord(lon);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      setTypedError(t.bothNumbers);
      return;
    }
    if (a < LAT_RANGE[0] || a > LAT_RANGE[1] || b < LON_RANGE[0] || b > LON_RANGE[1]) {
      setTypedError(t.outside(LAT_RANGE[0], LAT_RANGE[1], LON_RANGE[0], LON_RANGE[1]));
      return;
    }
    setTypedError(null);
    onTypedPoint([a, b]);
  };

  return (
    <div className={styles.tools}>
      {step === "start" && (
        <div>
          <ol className={styles.steps}>
            {t.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <button ref={startRef} type="button" className={`${styles.primary} ${highlightDraw ? "go-next" : ""}`} onClick={onStart}>
            {t.drawField}
          </button>
        </div>
      )}
      {drawing && (
        <div className={styles.drawBox}>
          <p ref={instructionRef} tabIndex={-1} className={styles.instruction}>
            {zoomOk ? t.tapCorners(draftCount) : t.zoomFirst}
          </p>
          <p role="status" className={styles.error}>
            {drawError ?? ""}
          </p>
          <p className={styles.small}>{t.onMap}</p>
          {/* Screen-reader and keyboard copy of the map buttons; hidden visually so they are not shown twice. */}
          <div className="sr-only">
            <button type="button" onClick={onFinish} aria-disabled={draftCount < 3 || undefined}>
              {t.finishField}
            </button>
            <button type="button" onClick={onUndo} aria-disabled={draftCount === 0 || undefined}>
              {t.undoCorner}
            </button>
            <button type="button" onClick={onCancel}>
              {t.cancelDrawing}
            </button>
          </div>
        </div>
      )}
      {step === "field" && field && (
        <div className={styles.fieldCard}>
          <p ref={fieldRef} tabIndex={-1}>
            <strong>{field.name ?? t.yourField}</strong>
            {field.areaHa !== null && <> · {field.areaHa >= 10 ? Math.round(field.areaHa) : field.areaHa.toFixed(1)}&nbsp;{t.ha}</>}
          </p>
          <details className={styles.more}>
            <summary>{t.centre}</summary>
            <p>
              <span className={styles.coords}>
                {field.center[0].toFixed(3)}° {t.ns}, {field.center[1].toFixed(3)}° {t.ew}
              </span>
              {t.centreNote}
            </p>
          </details>
          <div className={styles.row}>
            <button type="button" className={`${styles.primary} ${checking || checked ? "" : "go-next"}`} onClick={onCheck} aria-disabled={checking || undefined}>
              {checking ? t.loading : t.check}
            </button>
            <button type="button" className={styles.secondary} onClick={onClear}>
              {t.clear}
            </button>
          </div>
          <details className={styles.more}>
            <summary>{t.whereWeather}</summary>
            <p>{t.whereWeatherText(formatWindow(DEFAULT_SEASON, lang))}</p>
          </details>
        </div>
      )}
      <details className={styles.typed}>
        <summary>{t.enterCoords}</summary>
        <form onSubmit={submitTyped} className={styles.typedForm} noValidate>
          <label>
            <span>{t.lat}</span>
            <input
              inputMode="decimal"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              aria-invalid={!!typedError || undefined}
              aria-describedby={typedError ? "typed-error" : undefined}
            />
          </label>
          <label>
            <span>{t.lon}</span>
            <input
              inputMode="decimal"
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              aria-invalid={!!typedError || undefined}
              aria-describedby={typedError ? "typed-error" : undefined}
            />
          </label>
          <button type="submit" className={styles.secondary}>
            {t.usePoint}
          </button>
        </form>
        {typedError && (
          <p id="typed-error" role="alert" className={styles.error}>
            {typedError}
          </p>
        )}
      </details>
    </div>
  );
}
