"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLon } from "@/lib/map/geo";
import { GIBS_LAYERS, NDVI_STOPS, type ViewMode } from "@/lib/map/gibs";
import { copy, useLang } from "@/lib/i18n/lang";
import { fullDate, plural } from "@/lib/i18n/format";
import styles from "./MapTools.module.css";

const T = copy(
  {
    modes: { map: "Map", satellite: "Satellite", ndvi: "Plant greenness (NDVI)" } as Record<ViewMode, string>,
    mapView: "Map view",
    composite: " · 8-day composite",
    unavailable: (y: number) => `Imagery for ${y} is unavailable. Showing the latest available year.`,
    about: "About this imagery",
    aboutText: (title: string, m: number) =>
      `${title}. Served at zoom level 9, about ${m}\u00a0m per pixel at this latitude. Clouds can hide the ground.`,
    seams: " Images combine several satellite passes, which can leave visible seams.",
    hls: (date: string) =>
      ` Zoomed in close (level 10 and up), sharper NASA HLS images (Landsat 8/9 and Sentinel-2, 30\u00a0m) from the days around ${date} are laid on top, the nearest day uppermost. Each day covers only part of the area and can be cloudy.`,
    loadError: "Some images could not be loaded. This view needs an internet connection.",
    ndviShort: "0.1 bare or dry · 1.0 dense green plants",
    ndviNote:
      "NDVI from 0.1 (bare, dry or sparse) to 1.0 (dense green plants), colours from the GIBS MODIS NDVI colour map. Values below 0, such as open water, are left clear. Low values can also come from cloud or snow, not only from bare soil.",
    bothNumbers: "Enter both latitude and longitude as numbers, for example 53.2 and 63.6.",
    outside: (a: number, b: number, c: number, d: number) => `This map covers latitude ${a}–${b}° N and longitude ${c}–${d}° E.`,
    drawField: "Draw my field",
    tapCorners: (n: number) =>
      `Tap the map at each corner of your field, in order around it. ${n} ${plural("en", n, ["corner", "corners"])} so far${n < 3 ? " (at least 3 needed)" : ""}.`,
    zoomFirst: "Zoom in (the + button, the mouse wheel or two fingers) until you can see your field, then tap its corners in order around it.",
    onMap: "Finish, Undo and Cancel are on the map. You can also enter coordinates below.",
    finishField: "Finish field",
    undoCorner: "Undo last corner",
    cancelDrawing: "Cancel drawing",
    yourField: "Your field",
    ha: "ha",
    ns: "N",
    ew: "E",
    loading: "Loading NASA POWER data…",
    check: "Check this field",
    clear: "Clear",
    whereWeather: "Where the weather comes from",
    whereWeatherText:
      "NASA POWER, for the grid cell around the field's centre (tens of kilometres across), with a live request. Without internet only the 4 demo places work. The season window (1 Apr–30 Sep) and the frost split at 15 July were chosen for northern Kazakhstan; for a field elsewhere, check them first.",
    enterCoords: "Enter field coordinates",
    lat: "Latitude (° N)",
    lon: "Longitude (° E)",
    usePoint: "Use this point",
  },
  {
    modes: { map: "Карта", satellite: "Спутник", ndvi: "Зелень растений (NDVI)" } as Record<ViewMode, string>,
    mapView: "Вид карты",
    composite: " · 8-дневный композит",
    unavailable: (y: number) => `Снимков за ${y} год нет. Показан последний доступный год.`,
    about: "Об этих снимках",
    aboutText: (title: string, m: number) =>
      `${title}. Отдаётся на уровне масштаба 9, около ${m}\u00a0м на пиксель на этой широте. Облака могут закрывать землю.`,
    seams: " Снимки собраны из нескольких пролётов спутника, поэтому могут быть видны швы.",
    hls: (date: string) =>
      ` При сильном приближении (уровень 10 и выше) сверху кладутся более чёткие снимки NASA HLS (Landsat 8/9 и Sentinel-2, 30\u00a0м) за дни вокруг ${date}, ближайший день сверху. Каждый день покрывает только часть территории и может быть облачным.`,
    loadError: "Часть снимков не загрузилась. Для этого вида нужен интернет.",
    ndviShort: "0,1 голая или сухая земля · 1,0 густая зелень",
    ndviNote:
      "NDVI от 0,1 (голая, сухая или редкая растительность) до 1,0 (густые зелёные растения); цвета из шкалы GIBS MODIS NDVI. Значения ниже 0, например открытая вода, оставлены прозрачными. Низкие значения могут давать и облака или снег, а не только голая почва.",
    bothNumbers: "Введите широту и долготу числами, например 53,2 и 63,6.",
    outside: (a: number, b: number, c: number, d: number) => `Эта карта охватывает широту ${a}–${b}° с. ш. и долготу ${c}–${d}° в. д.`,
    drawField: "Нарисовать моё поле",
    tapCorners: (n: number) =>
      `Нажимайте на карту в каждом углу поля, по порядку вокруг него. Отмечено ${n} ${plural("ru", n, ["угол", "угла", "углов"])}${n < 3 ? " (нужно не меньше 3)" : ""}.`,
    zoomFirst: "Приблизьте карту (кнопкой +, колесом мыши или двумя пальцами), пока не увидите своё поле, затем отметьте его углы по порядку.",
    onMap: "Кнопки «Готово», «Отменить» и «Выйти» находятся на карте. Можно также ввести координаты ниже.",
    finishField: "Завершить поле",
    undoCorner: "Отменить последний угол",
    cancelDrawing: "Выйти из рисования",
    yourField: "Ваше поле",
    ha: "га",
    ns: "с. ш.",
    ew: "в. д.",
    loading: "Загрузка данных NASA POWER…",
    check: "Проверить это поле",
    clear: "Очистить",
    whereWeather: "Откуда берётся погода",
    whereWeatherText:
      "NASA POWER, для ячейки сетки вокруг центра поля (десятки километров в поперечнике), живым запросом. Без интернета работают только 4 демо-места. Окно сезона (1 апреля – 30 сентября) и граница заморозков 15 июля выбраны для севера Казахстана; для поля в другом месте сначала проверьте их.",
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

/** What the imagery is, its date, its resolution, and the NDVI colour scale. */
export function ImageryNote({
  mode,
  date,
  fellBack,
  seasonYear,
  lat,
  error,
}: {
  mode: ViewMode;
  date: string;
  fellBack: boolean;
  seasonYear: number;
  lat: number;
  error: boolean;
}) {
  const lang = useLang();
  const t = T[lang];
  if (mode === "map") return null;
  const layer = GIBS_LAYERS[mode];
  return (
    <div className={styles.note}>
      <p>
        NASA GIBS · {fullDate(lang, date)}{mode === "ndvi" && t.composite}
      </p>
      {fellBack && <p>{t.unavailable(seasonYear)}</p>}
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
          <div className={styles.ticks} aria-hidden="true">
            {[0.1, 0.5, 1.0].map((v) => (
              <span key={v} style={{ left: `${rampPct(v)}%` }} className={v === 0.1 ? styles.tickStart : v === 1 ? styles.tickEnd : undefined}>
                {v.toFixed(1)}
              </span>
            ))}
          </div>
          <p className={styles.small}>{t.ndviShort}</p>
        </div>
      )}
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
  const t = T[useLang()];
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
        <button ref={startRef} type="button" className={styles.secondary} onClick={onStart}>
          {t.drawField}
        </button>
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
            <span className={styles.coords}>
              {field.center[0].toFixed(3)}° {t.ns}, {field.center[1].toFixed(3)}° {t.ew}
            </span>
          </p>
          <div className={styles.row}>
            <button type="button" className={styles.primary} onClick={onCheck} aria-disabled={checking || undefined}>
              {checking ? t.loading : t.check}
            </button>
            <button type="button" className={styles.secondary} onClick={onClear}>
              {t.clear}
            </button>
          </div>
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
