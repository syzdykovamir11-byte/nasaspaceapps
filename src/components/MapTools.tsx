"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLon } from "@/lib/map/geo";
import { GIBS_LAYERS, MID_SEASON, NDVI_STOPS, type ViewMode } from "@/lib/map/gibs";
import { copy, useLang } from "@/lib/i18n/lang";
import { fullDate, LOCALE, type Lang } from "@/lib/i18n/format";
import { formatWindow } from "@/lib/indices/format";
import { DEFAULT_SEASON } from "@/lib/indices/season";
import styles from "./MapTools.module.css";

const T = copy(
  {
    modes: { map: "Map", satellite: "Satellite", ndvi: "Plant greenness" } as Record<ViewMode, string>,
    mapView: "Map view",
    imageOf: (date: string) => `Image of ${date} · NASA GIBS`,
    // The GIBS layer is an 8-day composite; gibs.ts does not say whether the date starts or ends the 8 days.
    composite: " · made from 8 days of satellite passes",
    midSeason: "Mid-July, when fields are growing.",
    winter: "Fields are usually bare or under snow now, so this image shows little.",
    showSummer: (day: string) => `Show the ${day} image`,
    unavailable: (y: number) => `There are no images for ${y}, so the latest year with images is shown.`,
    about: "About this picture",
    aboutText: (title: string, m: number) =>
      `${title}, from NASA GIBS. One dot of this image is about ${m} m on the ground at this latitude (zoom level 9). Clouds and snow can hide the ground and look like bare soil.`,
    seams: " Images combine several satellite passes, which can leave visible seams.",
    hls: (date: string) =>
      ` Zoomed in close (level 10 and up), sharper NASA HLS images (Landsat 8/9 and Sentinel-2, 30 m) from the days around ${date} are laid on top, the nearest day uppermost. Each day covers only part of the area and can be cloudy.`,
    loadError: "Some images could not be loaded. This view needs an internet connection.",
    legendLow: "Bare or dry ground",
    legendHigh: "Dense green plants",
    ndviNote:
      "Plant greenness is the NDVI index (no unit): from 0.1 (bare, dry or sparse plants) to 1.0 (dense green plants), colours from the GIBS MODIS NDVI colour map. Values below 0, such as open water, are left clear. Low values can also come from cloud or snow, not only from bare soil.",
    bothNumbers: "Enter both latitude and longitude as numbers, for example 53.2 and 63.6.",
    outside: (a: number, b: number, c: number, d: number) => `This map covers latitude ${a}–${b}° N and longitude ${c}–${d}° E.`,
    steps: [
      "Zoom in on the map (+) until you see your field.",
      "Tap the corners of the field, going around it (at least 3).",
      "Press “Finish field”.",
    ],
    drawField: "Draw my field",
    tapCorners: (n: number) => `Tap each corner of the field, going around it. Corners: ${n}${n < 3 ? " (at least 3 needed)" : ""}.`,
    zoomFirst: "First zoom in until you see your field (the + button, the mouse wheel or two fingers). Corners can only be set close up.",
    onMap: "The Finish field, Undo and Cancel buttons are on the map.",
    finishField: "Finish field",
    undoCorner: "Undo last corner",
    cancelDrawing: "Cancel drawing",
    yourField: "Your field",
    ha: "ha",
    centre: "Field centre",
    centreNote: "The weather is taken for this point.",
    ns: "N",
    ew: "E",
    loading: "Loading NASA weather history…",
    check: "Check this field",
    clear: "Clear",
    whereWeather: "Where the weather comes from",
    whereWeatherText: (win: string) =>
      `NASA POWER: an average over the area around the field, tens of kilometres across, not just your field. Your own field needs internet; without it only the 4 towns in the list work. The season (${win}) and the 15 July split between spring and autumn frosts were chosen for northern Kazakhstan; for a field elsewhere, check them first.`,
    enterCoords: "Enter field coordinates",
    lat: "Latitude (° N)",
    lon: "Longitude (° E)",
    usePoint: "Use this point",
  },
  {
    modes: { map: "Карта", satellite: "Снимок со спутника", ndvi: "Зелень растений" } as Record<ViewMode, string>,
    mapView: "Вид карты",
    imageOf: (date: string) => `Снимок от ${date} · NASA GIBS`,
    composite: " · собран из пролётов спутника за 8 дней",
    midSeason: "Середина июля, когда поля в росте.",
    winter: "Сейчас поля обычно голые или под снегом, снимок мало что покажет.",
    showSummer: (day: string) => `Показать снимок за ${day}`,
    unavailable: (y: number) => `Снимков за ${y} год нет, поэтому показан последний год, за который они есть.`,
    about: "Подробнее о снимке",
    aboutText: (title: string, m: number) =>
      `${title}, NASA GIBS. Одна точка снимка здесь — около ${m} м на местности (уровень масштаба 9). Облака и снег могут закрывать землю и выглядеть как голая почва.`,
    seams: " Снимки собраны из нескольких пролётов спутника, поэтому могут быть видны швы.",
    hls: (date: string) =>
      ` При сильном приближении (уровень 10 и выше) сверху кладутся более чёткие снимки NASA HLS (Landsat 8/9 и Sentinel-2, 30 м) за дни вокруг ${date}, ближайший день сверху. Каждый день покрывает только часть территории и может быть облачным.`,
    loadError: "Часть снимков не загрузилась. Для этого вида нужен интернет.",
    legendLow: "Голая или сухая земля",
    legendHigh: "Густая зелень",
    ndviNote:
      "Зелень растений — это индекс NDVI (без единиц): от 0,1 (голая, сухая земля или редкие растения) до 1,0 (густые зелёные растения); цвета из шкалы GIBS MODIS NDVI. Значения ниже 0, например открытая вода, оставлены прозрачными. Низкие значения могут давать и облака или снег, а не только голая почва.",
    bothNumbers: "Введите широту и долготу числами, например 53,2 и 63,6.",
    outside: (a: number, b: number, c: number, d: number) => `Эта карта охватывает широту ${a}–${b}° с. ш. и долготу ${c}–${d}° в. д.`,
    steps: [
      "Приблизьте карту (+), пока не увидите своё поле.",
      "Нажимайте на углы поля по кругу (не меньше 3).",
      "Нажмите «Готово».",
    ],
    drawField: "Нарисовать моё поле",
    tapCorners: (n: number) => `Нажимайте на каждый угол поля, обходя его по кругу. Углов: ${n}${n < 3 ? " (нужно хотя бы 3)" : ""}.`,
    zoomFirst: "Сначала приблизьте карту, чтобы увидеть своё поле (кнопка +, колесо мыши или двумя пальцами). Углы ставятся только вблизи.",
    onMap: "Кнопки «Готово», «Отменить» и «Выйти» — на карте.",
    finishField: "Готово",
    undoCorner: "Отменить последний угол",
    cancelDrawing: "Выйти из рисования",
    yourField: "Ваше поле",
    ha: "га",
    centre: "Центр поля",
    centreNote: "Погода берётся для этой точки.",
    ns: "с. ш.",
    ew: "в. д.",
    loading: "Загружаем историю погоды NASA…",
    check: "Проверить это поле",
    clear: "Очистить",
    whereWeather: "Откуда берётся погода",
    whereWeatherText: (win: string) =>
      `NASA POWER: среднее по округе в десятки километров вокруг поля, а не только по вашему полю. Для своего поля нужен интернет; без него работают только 4 города из списка. Сезон (${win}) и граница между весенними и осенними заморозками 15 июля выбраны для севера Казахстана; для поля в другом месте сначала проверьте их.`,
    enterCoords: "Ввести координаты поля",
    lat: "Широта (° с. ш.)",
    lon: "Долгота (° в. д.)",
    usePoint: "Использовать эту точку",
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
  return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2001, m! - 1, d!)));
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

/** Draw a field by tapping corners, or type a point. Both lead to "Check this field". */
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
}: {
  drawing: boolean;
  draftCount: number;
  zoomOk: boolean;
  drawError: string | null;
  field: { areaHa: number | null; center: LatLon } | null;
  onStart: () => void;
  onFinish: () => void;
  onUndo: () => void;
  onCancel: () => void;
  onClear: () => void;
  onCheck: () => void;
  onTypedPoint: (p: LatLon) => void;
  checking: boolean;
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
          <button ref={startRef} type="button" className={styles.secondary} onClick={onStart}>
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
            <strong>{t.yourField}</strong>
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
            <button type="button" className={styles.primary} onClick={onCheck} aria-disabled={checking || undefined}>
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
