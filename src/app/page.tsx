"use client";

import dynamic from "next/dynamic";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { LangSwitch } from "@/components/LangSwitch";
import switchStyles from "@/components/ThemeSwitch.module.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatWindow } from "@/lib/indices/format";
import type { Level } from "@/lib/indices/rank";
import { monthStrip } from "@/lib/indices/months";
import { summarizeSeason } from "@/lib/indices/threats";
import { MonthStrip } from "@/components/MonthStrip";
import { DataMethod } from "@/components/DataMethod";
import { CROP_BY_ID, SOURCES as CROP_SOURCES, type SourceTag } from "@/lib/crops/crops";
import { frostFreeByYear } from "@/lib/crops/frost";
import { frostDates as computeFrostDates } from "@/lib/crops/frostDates";
import { ACTION_SOURCES, type ActionSourceTag } from "@/lib/indices/actions";
import { cellSizeKm } from "@/lib/power/grid";
import { loadCachedSeries, loadDemoPoints } from "@/lib/power/load";
import { loadLiveSeries, topUpSeries } from "@/lib/power/live";
import { centroid, m2ToHa, MIN_DRAW_ZOOM, MIN_FIELD_M2, polygonAreaM2, selfIntersects, type LatLon } from "@/lib/map/geo";
import { GIBS_LAYERS, gibsTileUrl, hlsStack, imageryDate, latestImageryDate, type ViewMode } from "@/lib/map/gibs";
import { FieldTools, ImageryNote, ViewSwitch } from "@/components/MapTools";
import type { DemoPoint, PowerSeries } from "@/lib/power/types";
import { ROTATION_YEARS, RotationSection, type RotationInput } from "@/components/RotationSection";
import { ActionsNow, LEVEL_WORD, SeasonHeadlineList, seasonHeadline, threatTitle, ThreatItem } from "@/components/ThreatCard";
import threatStyles from "@/components/ThreatCard.module.css";
import { Tabs } from "@/components/Tabs";
import { copy, useLang } from "@/lib/i18n/lang";
import { fullDate, placeLabel, placeRegion, plural } from "@/lib/i18n/format";
import { smoothPage, smoothWheel } from "@/lib/smoothScroll";
import { LandCondition, LandSources } from "@/components/LandCondition";
import { DAYS_MAX, DAYS_MIN, SOW_MAX, SOW_MIN, SowingCheck, type SowingInput } from "@/components/SowingCheck";
import { PrintSheet } from "@/components/PrintSheet";
import { ShareBar } from "@/components/ShareBar";
import { cropName } from "@/lib/i18n/format";
import styles from "./page.module.css";

const T = copy(
  {
    loadingMap: "Loading map…",
    mapUnavailable: "Map unavailable",
    yourField: "Your field",
    crosses: "The lines cross. Tap the corners in order around the field, or undo the last ones.",
    tooSmall: "This is too small for a field. Put the corners further apart.",
    loadingPower: "Loading NASA POWER data…",
    status: (year: number, latest: boolean, place: string, parts: string) => `Season ${year}${latest ? " (latest)" : ""} for ${place}. ${parts}`,
    chooseLocation: "Where is your field?",
    tryAgain: "Try again",
    noPlaces: "No places available.",
    trySaved: "Choose the town nearest to you, or draw your field on the map.",
    mapView: "Map view",
    imageryFallback: "Satellite pictures need the internet, so the plain map is shown. The towns in the list work without the internet.",
    prevSeason: "Previous season",
    nextSeason: "Next season",
    season: "Season",
    latest: " (latest)",
    backTo: (y: number) => `Back to ${y}`,
    steps: [
      "Choose your place on the left: a nearby town, or draw your own field.",
      "See how this season's weather compares with every season here since 1981.",
      "Compare crop rotations for that place.",
    ],
    stepsTitle: "Three steps",
    notEnough: "There are not enough complete seasons in the data for this place to compare.",
    pastSeason: " · Past season",
    areaNote: (since: number) =>
      `Weather for the area around the point, not only your field. Compared with every season here since ${since}.`,
    sourceLine: (through: string) => `Source: NASA POWER (a NASA calculation for the area), data through ${through}`,
    seasonEnded: " · Season over",
    seasonSoFar: (through: string) => ` · Season in progress: counted to ${through}, numbers may still change`,
    compareCrops: "Compare crop rotations",
    fieldHealth: "How this season went",
    monthly: "A usual year, month by month",
    noTypicalYear: "No complete calendar year in the data for this place, so there is no typical-year table.",
    sourcesTitle: "Where the numbers come from",
    sourcesIntro: "This page is for checking, by you or your agronomist.",
    sourcesMain: (since: string | null) => [
      `Weather and soil moisture: NASA POWER, a NASA calculation for the area around the point, day by day${since ? ` since ${since}` : ""}.`,
      "Crops (how long they grow, how much water they need, nitrogen): the FAO guide (the UN food and agriculture organisation) and the Government of Saskatchewan.",
      "Land condition: Kazakhstan's official national environment report (Ministry of Ecology) and UN land data (UNCCD).",
    ],
    adviceSources: "Where the tips come from",
    cropSources: "Where the crop data comes from",
    landSources: "Where the land figures come from",
    read: "checked",
    limits: "Weather alone cannot tell whether crops were damaged. Check the field yourself.",
    notKnow: "What this tool does not know",
    notKnowItems: (ns: number, ew: number) => [
      `Your field itself. Every number is the average over about ${ns} × ${ew} km around the point, so a hollow, a slope or a lake nearby is not seen.`,
      "Measurements at your farm. NASA POWER weather is a model estimate (MERRA-2 reanalysis), compared with one weather station (Kustanai) near one demo place, not measured in your field.",
      "Crop damage or yield. “Unusual” means unusual for this place since 1981, not that crops were harmed.",
      "Soil type, pests, prices and markets. There is no data for these in the tool.",
      "The future. It counts past seasons; it is not a forecast.",
    ],
    tabSeason: "Season",
    tabCrops: "Crops",
    tabSources: "Sources",
    placesAndMap: "Places and map settings",
    lead: "See how this season's weather around you compares with every season since 1981, and compare crops before sowing.",
    exampleTitle: (place: string) => `This is an example: ${place}.`,
    exampleText: "Choose the town nearest to you, or draw your own field on the map.",
    exampleButton: "Choose my place",
    footer: "Use these results with local agricultural advice.",
    imagery: "Imagery",
    zoomIn: "Zoom in (+), then tap the corners of your field",
    corners: (n: number) => `${n} ${plural("en", n, ["corner", "corners"])}`,
    finishField: "Finish field",
    undo: "Undo",
    cancel: "Cancel",
    seasonPicker: "Season picker",
    results: "Results",
    changeLocation: "Change location",
    yourSeason: "Your season",
    chooseFirstCrops: "Choose a place or check your field first.",
    loadError: (what: "places" | "place", network: boolean) =>
      network
        ? `Could not load ${what === "places" ? "the list of towns" : "the weather for this place"}. Check the internet and try again.`
        : `${what === "places" ? "The list of towns" : "The weather data for this place"} came back unusable. Try again later.`,
    more: "More",
  },
  {
    loadingMap: "Загрузка карты…",
    mapUnavailable: "Карта недоступна",
    yourField: "Ваше поле",
    crosses: "Линии пересекаются. Отмечайте углы по порядку вокруг поля или отмените последние.",
    tooSmall: "Слишком маленький контур для поля. Поставьте углы дальше друг от друга.",
    loadingPower: "Загрузка данных NASA POWER…",
    status: (year: number, latest: boolean, place: string, parts: string) => `Сезон ${year}${latest ? " (последний)" : ""}, ${place}. ${parts}`,
    chooseLocation: "Где ваше поле?",
    tryAgain: "Попробовать снова",
    noPlaces: "Нет доступных мест.",
    trySaved: "Выберите ближайший к вам город или нарисуйте своё поле на карте.",
    mapView: "Вид карты",
    imageryFallback: "Для спутниковых снимков нужен интернет, поэтому показана обычная карта. Города из списка работают без интернета.",
    prevSeason: "Предыдущий сезон",
    nextSeason: "Следующий сезон",
    season: "Сезон",
    latest: " (последний)",
    backTo: (y: number) => `Вернуться к ${y}`,
    steps: [
      "Выберите место слева: ближайший город или своё поле.",
      "Посмотрите, как погода этого сезона отличается от всех сезонов здесь с 1981 года.",
      "Сравните севообороты для этого места.",
    ],
    stepsTitle: "Три шага",
    notEnough: "Для этого места в данных недостаточно полных сезонов для сравнения.",
    pastSeason: " · Прошлый сезон",
    areaNote: (since: number) =>
      `Погода по округе вокруг точки, не только по вашему полю. Сравнение со всеми сезонами здесь с ${since} года.`,
    sourceLine: (through: string) => `Источник: NASA POWER (расчёт NASA по округе), данные по ${through}`,
    seasonEnded: " · Сезон завершён",
    seasonSoFar: (through: string) => ` · Сезон идёт: посчитано по ${through}, цифры ещё могут измениться`,
    compareCrops: "Сравнить севообороты",
    fieldHealth: "Как прошёл этот сезон",
    monthly: "Обычный год по месяцам",
    noTypicalYear: "Для этого места в данных нет полного календарного года, поэтому таблицы типичного года нет.",
    sourcesTitle: "Откуда берутся цифры",
    sourcesIntro: "Эта страница для проверки — вам или вашему агроному.",
    sourcesMain: (since: string | null) => [
      `Погода и влажность почвы: NASA POWER — расчёт NASA по округе вокруг точки, по дням${since ? ` с ${since}` : ""}.`,
      "Культуры (сколько растут, сколько воды нужно, азот): справочник FAO (продовольственная организация ООН) и правительство Саскачевана.",
      "Состояние земель: официальный национальный доклад об окружающей среде Казахстана (Министерство экологии) и данные ООН о землях (UNCCD).",
    ],
    adviceSources: "Откуда советы",
    cropSources: "Откуда данные о культурах",
    landSources: "Откуда цифры о землях",
    read: "проверено",
    limits: "Одна погода не скажет, пострадали ли посевы. Проверьте поле сами.",
    notKnow: "Чего этот инструмент не знает",
    notKnowItems: (ns: number, ew: number) => [
      `Самого вашего поля. Каждое число — среднее по округе примерно ${ns} × ${ew} км вокруг точки, поэтому низина, склон или озеро рядом не видны.`,
      "Замеров в вашем хозяйстве. Погода NASA POWER — модельная оценка (реанализ MERRA-2), сверенная с одной метеостанцией (Кустанай) у одного из демо-мест, а не замер на вашем поле.",
      "Повреждений посевов и урожая. «Необычно» значит необычно для этого места с 1981 года, а не что посевы пострадали.",
      "Типа почвы, вредителей, цен и рынков. Данных о них в инструменте нет.",
      "Будущего. Здесь считаются прошлые сезоны; это не прогноз.",
    ],
    tabSeason: "Сезон",
    tabCrops: "Культуры",
    tabSources: "Источники",
    placesAndMap: "Места и настройки карты",
    lead: "Посмотрите, как погода в вашей округе в этом сезоне отличается от всех сезонов с 1981 года, и сравните культуры перед посевом.",
    exampleTitle: (place: string) => `Это пример: ${place}.`,
    exampleText: "Выберите ближайший к вам город или нарисуйте своё поле на карте.",
    exampleButton: "Выбрать своё место",
    footer: "Используйте эти результаты вместе с советами местных агрономов.",
    imagery: "Снимки",
    zoomIn: "Приблизьте карту (+), затем отметьте углы поля",
    corners: (n: number) => `${n} ${plural("ru", n, ["угол", "угла", "углов"])}`,
    finishField: "Готово",
    undo: "Отменить",
    cancel: "Выйти",
    seasonPicker: "Выбор сезона",
    results: "Результаты",
    changeLocation: "Сменить место",
    yourSeason: "Ваш сезон",
    chooseFirstCrops: "Сначала выберите место или проверьте своё поле.",
    loadError: (what: "places" | "place", network: boolean) =>
      network
        ? `Не удалось загрузить ${what === "places" ? "список городов" : "погоду для этого места"}. Проверьте интернет и попробуйте снова.`
        : `${what === "places" ? "Список городов пришёл" : "Данные о погоде для этого места пришли"} в непригодном виде. Попробуйте позже.`,
    more: "Подробнее",
  },
);

// Leaflet touches `window`, so the map renders on the client only.
const PointMap = dynamic(() => import("@/components/PointMap"), {
  ssr: false,
  loading: () => <div className={styles.mapPlaceholder}>…</div>,
});

/** Shown on first visit when the address names no place: cached data, so it works offline. */
const EXAMPLE_PLACE = "kostanay";

type Load<T> = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; data: T };


export default function Home() {
  const lang = useLang();
  const t = T[lang];
  const [points, setPoints] = useState<Load<DemoPoint[]>>({ state: "loading" });
  const [pointsAttempt, setPointsAttempt] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  // True while the place on screen is the start example (no place in the address yet), not the farmer's choice.
  const [example, setExample] = useState(false);
  // Map view and the farmer's own field (drawn or typed). "field" in `selected` means that field.
  const [viewMode, setViewMode] = useState<ViewMode>("map");
  const [imageryError, setImageryError] = useState<string | null>(null);
  // True while the satellite view was chosen automatically at start (not by the farmer).
  const [autoImagery, setAutoImagery] = useState(false);
  const [imageryFallbackNote, setImageryFallbackNote] = useState(false);
  // True after "Show the 15 July image" (winter): the imagery uses mid-July instead of the newest date.
  // Reset when the farmer changes the view or the place.
  const [summerImagery, setSummerImagery] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<LatLon[]>([]);
  const [field, setField] = useState<{ ring: LatLon[] | null; center: LatLon; areaHa: number | null } | null>(null);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState(0);
  // null = the latest complete season. A new place resets it (see choose()).
  const [seasonYear, setSeasonYear] = useState<number | null>(null);
  const [seriesAttempt, setSeriesAttempt] = useState(0);
  // Result of the last finished load, tagged with the place and attempt it belongs to.
  const [loaded, setLoaded] = useState<{ key: string; result: Load<PowerSeries> } | null>(null);
  const seasonRef = useRef<HTMLElement>(null);
  const placesRef = useRef<HTMLElement>(null);
  // Smooth wheel, touchpad and keyboard scrolling: inside the two floating panels, and for the whole page on narrow
  // screens (see src/lib/smoothScroll.ts). The map keeps its own wheel zoom.
  useEffect(() => {
    const offs = [placesRef.current, seasonRef.current].filter((el): el is HTMLElement => !!el).map(smoothWheel);
    offs.push(smoothPage());
    return () => offs.forEach((off) => off());
  }, []);
  // Briefly highlights the place list after "Change location".
  const [flashPlaces, setFlashPlaces] = useState(false);
  const [tab, setTab] = useState<"season" | "rotations" | "data">("season");
  // Kept here so the farmer's rotation survives switching places.
  const [rotation, setRotation] = useState<RotationInput>({ years: Array(ROTATION_YEARS).fill(null), priority: "soil", days: {} });
  // "When to sow" check; null values mean the defaults (see SowingCheck).
  const [sowing, setSowing] = useState<SowingInput>({ sow: null, days: null });
  // True once the start state was read from the address, so writing the address back cannot wipe it first.
  const [urlRead, setUrlRead] = useState(false);

  const fieldId = field ? `field:${field.center[0].toFixed(4)},${field.center[1].toFixed(4)}` : null;
  const loadKey = selected === "field" ? (fieldId ? `${fieldId}#${seriesAttempt}` : null) : selected ? `${selected}#${seriesAttempt}` : null;
  const series: Load<PowerSeries> | null = !loadKey
    ? null
    : loaded?.key === loadKey
      ? loaded.result
      : { state: "loading" };

  useEffect(() => {
    const ac = new AbortController();
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    loadDemoPoints(ac.signal)
      .then((data) => {
        setPoints({ state: "ready", data });
        // Map-first like the team prototype: start on satellite imagery when online; offline keeps the borders map.
        if (navigator.onLine) {
          setViewMode((m) => (m === "map" ? "satellite" : m));
          setAutoImagery(true);
        }
        // Optional start state from the address, e.g. ?place=kostanay&season=1991&rotation=wheat,wheat,barley
        // (for sharing a view and for the demo). Unknown values are ignored.
        const q = new URLSearchParams(window.location.search);
        const place = q.get("place");
        if (place && data.some((p) => p.id === place)) {
          setSelected(place);
          // A shared link opens straight on the result: on a phone, scroll the results into view shortly after
          // start (a short timer, so cached demo data has usually rendered by then).
          if (window.innerWidth < 1280) {
            scrollTimer = setTimeout(() => {
              if (window.scrollY > 0) return; // the farmer has already scrolled
              scrollToResults(false);
            }, 400);
          }
        }
        const season = Number(q.get("season"));
        if (Number.isInteger(season) && season > 1900) setSeasonYear(season);
        const rot = (q.get("rotation") ?? "").split(",");
        if (rot.length === ROTATION_YEARS && rot.every((id) => Object.hasOwn(CROP_BY_ID, id))) {
          setRotation((r) => ({ ...r, years: rot }));
        }
        const priority = q.get("priority");
        if (priority === "soil" || priority === "water") setRotation((r) => ({ ...r, priority }));
        // A shared own field: ?lat=53.21&lon=63.62 (checked live, like a typed point).
        const lat = Number(q.get("lat"));
        const lon = Number(q.get("lon"));
        // Number("") is 0, so empty values must not count as a point at 0, 0.
        if (!place && q.get("lat")?.trim() && q.get("lon")?.trim() && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
          setField({ ring: null, center: [lat, lon], areaHa: null });
          setSelected("field");
        }
        const int = (k: string, lo: number, hi: number) => {
          const n = Number(q.get(k));
          return q.get(k)?.trim() && Number.isInteger(n) && n >= lo && n <= hi ? n : null;
        };
        setSowing({ sow: int("sow", SOW_MIN, SOW_MAX), days: int("days", DAYS_MIN, DAYS_MAX) });
        // No place in the address: never open on an empty screen. Show the cached Kostanay result as a labelled
        // example (offline-safe) until the farmer picks a place.
        const hasField = !place && q.get("lat")?.trim() && q.get("lon")?.trim();
        if (!(place && data.some((p) => p.id === place)) && !hasField && data.some((p) => p.id === EXAMPLE_PLACE)) {
          setSelected(EXAMPLE_PLACE);
          setExample(true);
        }
        setUrlRead(true);
      })
      .catch((e: unknown) => {
        if (!ac.signal.aborted) setPoints({ state: "error", message: errorDetail(e) });
      });
    return () => {
      ac.abort();
      clearTimeout(scrollTimer);
    };
  }, [pointsAttempt]);

  useEffect(() => {
    if (!selected || !loadKey) return;
    const ac = new AbortController();
    const load =
      selected === "field" && field
        ? loadLiveSeries(
            field.center[0],
            field.center[1],
            "Your field",
            ac.signal,
          )
        : loadCachedSeries(selected, ac.signal);
    load
      .then((data) => {
        setLoaded({ key: loadKey, result: { state: "ready", data } });
        // Demo places: show the saved copy at once, then add the days NASA POWER has published since (offline: no change).
        if (selected === "field") return;
        return topUpSeries(data, ac.signal).then((fresh) => {
          if (!ac.signal.aborted && fresh !== data) setLoaded({ key: loadKey, result: { state: "ready", data: fresh } });
        });
      })
      .catch((e: unknown) => {
        if (!ac.signal.aborted) setLoaded({ key: loadKey, result: { state: "error", message: errorDetail(e) } });
      });
    return () => ac.abort();
    // `field` is read only for its centre, which is part of loadKey; depending on the whole object would
    // reload the cached demo places every time a field is drawn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, loadKey]);

  const readyData = series?.state === "ready" ? series.data : null;
  const summary = useMemo(
    () => (readyData ? (summarizeSeason(readyData, seasonYear ?? undefined) ?? summarizeSeason(readyData)) : null),
    [readyData, seasonYear],
  );
  const strip = useMemo(() => (readyData ? monthStrip(readyData) : null), [readyData]);
  const ffy = useMemo(() => (readyData ? frostFreeByYear(readyData) : []), [readyData]);
  const frostDates = useMemo(() => computeFrostDates(ffy), [ffy]);
  const frostPeriod = ffy.length ? `${ffy[0]!.year}–${ffy[ffy.length - 1]!.year}` : "";
  const latestYear = summary?.years[summary.years.length - 1];
  // Default days for the sowing check: the shortest FAO value of the first crop in the rotation that has one,
  // else spring wheat (the main crop of the region).
  const sowCrop = rotation.years.map((id) => (id ? CROP_BY_ID[id] : undefined)).find((c) => c?.growingDays) ?? CROP_BY_ID.wheat!;
  const defaultDays = { days: sowCrop.growingDays![0], crop: cropName(lang, sowCrop) };

  // The address that reopens this view: place (or own point), season, rotation and the sowing check.
  const shareQuery = useMemo(() => {
    const q = new URLSearchParams();
    if (selected === "field" && field) {
      q.set("lat", field.center[0].toFixed(4));
      q.set("lon", field.center[1].toFixed(4));
    } else if (selected && !example) q.set("place", selected);
    // Only a season that is actually shown: an unknown year from a link falls back to the latest and is dropped.
    if (selected && !example && seasonYear !== null && summary?.year === seasonYear) q.set("season", String(seasonYear));
    if (rotation.years.every((y) => y !== null)) q.set("rotation", rotation.years.join(","));
    if (rotation.priority !== "soil") q.set("priority", rotation.priority);
    if (sowing.sow !== null) q.set("sow", String(sowing.sow));
    if (sowing.days !== null) q.set("days", String(sowing.days));
    // Plain commas keep the link readable (?rotation=wheat,wheat,barley); they are allowed in a query string.
    return q.toString().replace(/%2C/g, ",");
  }, [selected, example, field, seasonYear, summary?.year, rotation.years, rotation.priority, sowing]);
  useEffect(() => {
    if (!urlRead) return;
    const path = `${window.location.pathname}${shareQuery ? `?${shareQuery}` : ""}`;
    if (path !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(window.history.state, "", path);
  }, [shareQuery, urlRead]);
  // Only used by the share bar and the print sheet, which render after the place's data has loaded (client only).
  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}${shareQuery ? `?${shareQuery}` : ""}`;
  const selectedPoint =
    selected === "field"
      ? { id: "field", label: t.yourField, region: "", lat: field?.center[0] ?? 0, lon: field?.center[1] ?? 0 }
      : points.state === "ready"
        ? points.data.find((p) => p.id === selected)
        : undefined;

  // Imagery for the satellite / NDVI views: the newest image for the current season (or before a place is chosen),
  // mid-July of the year for a past season, so its fields are seen in the growing season.
  const imageryYear = summary?.year ?? new Date().getUTCFullYear();
  const showLatest = !summary || summary.year === latestYear;
  const imagery = viewMode === "map" ? null : (() => {
    const layer = GIBS_LAYERS[viewMode];
    const d = showLatest && !summerImagery ? { date: latestImageryDate(layer), fellBack: false } : imageryDate(layer, imageryYear);
    // Satellite view: sharper 30 m HLS tiles stacked on top when zoomed in to field scale.
    const detail = viewMode === "satellite" ? hlsStack(d.date).map((h) => h.url) : [];
    return { layer, ...d, url: gibsTileUrl(layer, d.date), detail };
  })();

  /** A new or changed field is only checked when the farmer presses "Check this field". */
  function replaceField(next: typeof field) {
    setField(next);
    if (selected === "field") setSelected(null);
  }
  function startDrawing() {
    setDraft([]);
    setDrawError(null);
    setDrawing(true);
    setAutoImagery(false);
    if (window.innerWidth < 1280) {
      requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.querySelector(`.${styles.mapLayer}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      });
    }
    // Fields are easier to outline on imagery than on the plain borders map.
    if (viewMode === "map") {
      setViewMode("satellite");
      setImageryError(null);
    }
  }
  function finishDrawing() {
    if (draft.length < 3) return;
    if (selfIntersects(draft)) {
      setDrawError(t.crosses);
      return;
    }
    const m2 = polygonAreaM2(draft);
    if (m2 < MIN_FIELD_M2) {
      setDrawError(t.tooSmall);
      return;
    }
    setDrawError(null);
    replaceField({ ring: draft, center: centroid(draft), areaHa: m2ToHa(m2) });
    setDraft([]);
    setDrawing(false);
  }
  function checkField() {
    if (!field) return;
    choose("field");
  }

  function scrollToResults(moveFocus: boolean) {
    if (window.innerWidth >= 1280) return; // floating layout: results are always on screen
    const target = document.getElementById("season-picker") ?? seasonRef.current;
    if (!target || target.getBoundingClientRect().top < window.innerHeight * 0.6) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (moveFocus) document.getElementById("results-panel-season")?.focus({ preventScroll: true });
  }

  function compareCrops() {
    setTab("rotations");
    requestAnimationFrame(() => {
      seasonRef.current?.scrollTo({ top: 0 });
      if (window.innerWidth < 1280) seasonRef.current?.scrollIntoView({ block: "start" });
      document.getElementById("results-panel-rotations")?.focus({ preventScroll: true });
    });
  }

  // Source tags on the cards link to "#src-…"; the advice sources now live on the Sources tab, so open it first.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#src-"]');
      if (!a) return;
      e.preventDefault();
      const id = a.getAttribute("href")!.slice(1);
      setTab("data");
      // Open the closed list that holds this source line.
      const list = document.getElementById(id)?.closest("details");
      if (list) list.open = true;
      // Move keyboard and screen-reader focus to the source line, since the link that had it is now hidden.
      requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!target) return;
        target.tabIndex = -1;
        target.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        target.focus({ preventScroll: true });
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  /** Clears the chosen place, brings the place list into view and briefly highlights it, so a new one can be picked. */
  function changeLocation() {
    setSelected(null);
    setExample(false);
    setSummerImagery(false);
    setSeasonYear(null);
    setTab("season");
    focusPlaces();
  }

  /** Brings the place list into view and briefly highlights it, without clearing what is shown. */
  function focusPlaces() {
    const heading = document.getElementById("where");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading?.closest("aside")?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (window.innerWidth < 1280) heading?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    heading?.focus({ preventScroll: true });
    // Restart the highlight even when the button is pressed twice in a row.
    setFlashPlaces(false);
    requestAnimationFrame(() => setFlashPlaces(true));
  }

  function choose(id: string) {
    setSelected(id);
    setExample(false);
    setSummerImagery(false);
    setTab("season");
    // A new place starts at its latest season, so a past year never sticks silently.
    setSeasonYear(null);
    // On a phone the result is below the fold: bring the season (stepper, then results) into view, and move
    // keyboard focus into the results so the next Tab continues there.
    requestAnimationFrame(() => scrollToResults(true));
  }

  let status = "";
  if (series?.state === "loading") status = t.loadingPower;
  if (series?.state === "ready" && summary && readyData) {
    status = t.status(
      summary.year,
      summary.year === summary.years[summary.years.length - 1],
      placeLabel(lang, readyData.id, readyData.label),
      seasonHeadline(lang, summary.threats),
    );
  }

  const cell = readyData ? cellSizeKm(readyData.lat) : null;

  const placesBlock = (
    <section
      aria-labelledby="where"
      className={`${styles.block} ${flashPlaces ? styles.flash : ""}`}
      onAnimationEnd={() => setFlashPlaces(false)}
    >
      <h2 id="where" tabIndex={-1}>{t.chooseLocation}</h2>
      {points.state === "loading" && (
        <ul className={styles.pointList} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>
              <div className={styles.pointSkeleton} />
            </li>
          ))}
        </ul>
      )}
      {points.state === "error" && (
        <div role="alert" className={styles.error}>
          <p>{t.loadError("places", isNetworkError(points.message))}</p>
          <details className={styles.errorMore}>
            <summary>{t.more}</summary>
            <p>{points.message}</p>
          </details>
          <button type="button" className={styles.retry} onClick={() => setPointsAttempt((n) => n + 1)}>
            {t.tryAgain}
          </button>
        </div>
      )}
      {points.state === "ready" && points.data.length === 0 && <p>{t.noPlaces}</p>}
      {points.state === "ready" && points.data.length > 0 && (
        <>
          <p className={styles.muted}>{t.trySaved}</p>
          <ul className={styles.pointList}>
            {points.data.map((p) => (
              <li key={p.id}>
                <button type="button" className={styles.pointButton} aria-pressed={selected === p.id} onClick={() => choose(p.id)}>
                  <span>{placeLabel(lang, p.id, p.label)}</span>
                  <span className={styles.muted}>{placeRegion(lang, p.id, p.region)}</span>
                </button>
              </li>
            ))}
          </ul>
          <FieldTools
            drawing={drawing}
            draftCount={draft.length}
            zoomOk={mapZoom >= MIN_DRAW_ZOOM}
            drawError={drawError}
            field={field}
            onStart={startDrawing}
            onFinish={finishDrawing}
            onUndo={() => setDraft((d) => d.slice(0, -1))}
            onCancel={() => {
              setDraft([]);
              setDrawing(false);
            }}
            onClear={() => replaceField(null)}
            onCheck={checkField}
            onTypedPoint={(c) => replaceField({ ring: null, center: c, areaHa: null })}
            checking={selected === "field" && series?.state === "loading"}
          />
        </>
      )}
    </section>
  );

  const viewBlock = (
    <section aria-labelledby="view" className={styles.block}>
      <h2 id="view">{t.mapView}</h2>
      <ViewSwitch
        mode={viewMode}
        onChange={(m) => {
          setViewMode(m);
          setImageryError(null);
          setAutoImagery(false);
          setImageryFallbackNote(false);
          setSummerImagery(false);
        }}
      />
      {imageryFallbackNote && viewMode === "map" && (
        <p className={styles.muted} role="status">
          {t.imageryFallback}
        </p>
      )}
      {imagery && (
        <ImageryNote
          mode={viewMode}
          date={imagery.date}
          fellBack={imagery.fellBack}
          seasonYear={imageryYear}
          lat={field?.center[0] ?? readyData?.lat ?? 53}
          error={imageryError === imagery.url}
          onShowSummer={() => setSummerImagery(true)}
        />
      )}
    </section>
  );

  const stepper = summary && latestYear !== undefined && (
    <div className={styles.stepper}>
      {/* Previous, label, select and next always stay on one row; only "Back to" may wrap below. */}
      <div className={styles.stepRow}>
      <button
        type="button"
        className={styles.stepButton}
        aria-label={t.prevSeason}
        aria-disabled={summary.year === summary.years[0] || undefined}
        onClick={() => {
          const i = summary.years.indexOf(summary.year);
          if (i > 0) setSeasonYear(summary.years[i - 1]!);
        }}
      >
        <span className={`${styles.chevron} ${styles.chevronLeft}`} aria-hidden="true" />
      </button>
      <label htmlFor="season-year" className={styles.stepLabel}>
        {t.season}
      </label>
      <select
        id="season-year"
        value={summary.year}
        onChange={(e) => {
          const y = Number(e.target.value);
          setSeasonYear(y === latestYear ? null : y);
        }}
      >
        {[...summary.years].reverse().map((y) => (
          <option key={y} value={y}>
            {y}
            {y === latestYear ? t.latest : ""}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={styles.stepButton}
        aria-label={t.nextSeason}
        aria-disabled={summary.year === latestYear || undefined}
        onClick={() => {
          const i = summary.years.indexOf(summary.year);
          if (i < summary.years.length - 1) {
            const y = summary.years[i + 1]!;
            setSeasonYear(y === latestYear ? null : y);
          }
        }}
      >
        <span className={`${styles.chevron} ${styles.chevronRight}`} aria-hidden="true" />
      </button>
      </div>
      {summary.year !== latestYear && (
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => {
            setSeasonYear(null);
            requestAnimationFrame(() => document.getElementById("season-year")?.focus());
          }}
        >
          {t.backTo(latestYear)}
        </button>
      )}
    </div>
  );

  const seasonPanel = (
    <>
      {!series && (
        <div className={styles.stepsBox}>
          <h2 className={styles.stepsTitle}>{t.stepsTitle}</h2>
          <ol className={styles.stepList}>
            {t.steps.map((step, i) => (
              <li key={i} className={i === 0 ? styles.stepNow : undefined}>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
      {series?.state === "loading" && <p>{t.loadingPower}</p>}
      {series?.state === "error" && (
        <div role="alert" className={styles.error}>
          <p>
            {selectedPoint ? `${placeLabel(lang, selectedPoint.id, selectedPoint.label)}: ` : ""}
            {t.loadError("place", isNetworkError(series.message))}
          </p>
          <details className={styles.errorMore}>
            <summary>{t.more}</summary>
            <p>{series.message}</p>
          </details>
          <button type="button" className={styles.retry} onClick={() => setSeriesAttempt((n) => n + 1)}>
            {t.tryAgain}
          </button>
        </div>
      )}
      {series?.state === "ready" && !summary && <p>{t.notEnough}</p>}
      {series?.state === "ready" && summary && cell && (
        <>
          <p className={styles.seasonLine}>
            <strong>{placeLabel(lang, series.data.id, series.data.label)}</strong><br />
            {formatWindow(summary.window, lang)} {summary.year}
            {summary.year !== latestYear
              ? t.pastSeason
              : series.data.end > `${summary.year}-${String(summary.window.endMonth).padStart(2, "0")}-${String(summary.window.endDay).padStart(2, "0")}`
                ? t.seasonEnded
                : t.seasonSoFar(fullDate(lang, series.data.end))}
          </p>
          <SeasonHeadlineList threats={summary.threats} />
          <p className={styles.areaNote}>{t.areaNote(summary.years[0]!)}</p>
          <button type="button" className={styles.continueButton} onClick={compareCrops}>
            {t.compareCrops}
          </button>
          <h3 className={styles.healthTitle}>{t.fieldHealth}</h3>
          <p className={styles.sourceLine}>{t.sourceLine(fullDate(lang, series.data.end))}</p>
          <ul className={threatStyles.rows}>
            {summary.threats.map((th) => (
              <ThreatItem
                key={th.id}
                threat={th}
                summary={summary}
                series={series.data}
                onPickYear={(y) => setSeasonYear(y === latestYear ? null : y)}
                frostDates={frostDates}
                frostPeriod={frostPeriod}
              />
            ))}
          </ul>
          <ActionsNow threats={summary.threats} year={summary.year} latest={summary.year === latestYear} />
          <LandCondition placeId={series.data.id} />
          <details className={styles.more}>
            <summary>{t.monthly}</summary>
            {strip ? (
              <MonthStrip strip={strip} window={summary.window} />
            ) : (
              <p className={styles.muted}>{t.noTypicalYear}</p>
            )}
          </details>
          <p className={styles.limits}>{t.limits}</p>
          <details className={styles.more}>
            <summary>{t.notKnow}</summary>
            <ul className={styles.notKnow}>
              {t.notKnowItems(Math.round(cell.northSouth), Math.round(cell.eastWest)).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
          {!example && <ShareBar url={shareUrl} />}
        </>
      )}
    </>
  );

  const TABS = [
    { id: "season" as const, label: t.tabSeason },
    { id: "rotations" as const, label: t.tabCrops },
    { id: "data" as const, label: t.tabSources },
  ];

  return (
    <>
    {readyData && summary && !example && (
      <PrintSheet series={readyData} summary={summary} ffy={ffy} sowing={sowing} defaultDays={defaultDays.days} rotation={rotation} url={shareUrl} />
    )}
    <div className={styles.app}>
      <aside ref={placesRef} className={`${styles.panel} ${styles.left}`} aria-label={t.placesAndMap}>
        <header className={styles.header}>
          <div className={styles.headerRow}>
            <h1>Field Tracker</h1>
            <div className={switchStyles.headerSwitches}>
              <LangSwitch />
              <ThemeSwitch />
            </div>
          </div>
          <p className={styles.lead}>{t.lead}</p>
        </header>
        {placesBlock}
        {viewBlock}
        <footer className={styles.footer}>
          <p>{t.footer}</p>
        </footer>
      </aside>

      <div className={styles.mapLayer}>
        {points.state === "ready" && points.data.length > 0 ? (
          <PointMap
            fill
            points={points.data}
            selected={selected}
            onSelect={choose}
            mode={viewMode}
            tileUrl={imagery?.url ?? null}
            detailUrls={imagery?.detail ?? []}
            tileAttribution={`${t.imagery}: <a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noreferrer">NASA GIBS</a>`}
            onImageryLoad={() => {
              // Imagery works: from now on a failed tile shows the note instead of switching views.
              if (autoImagery) setAutoImagery(false);
            }}
            onImageryError={() => {
              // The automatic satellite start must never leave the demo on an empty layer.
              if (autoImagery) {
                setAutoImagery(false);
                setViewMode("map");
                setImageryFallbackNote(true);
                return;
              }
              setImageryError(imagery?.url ?? "error");
            }}
            drawing={drawing}
            draft={draft}
            field={field?.ring ?? null}
            fieldCenter={field?.center ?? null}
            onAddCorner={(c) => {
              setDrawError(null);
              setDraft((d) => [...d, c]);
            }}
            onZoom={setMapZoom}
          />
        ) : null}
        {drawing && (
          // Drawing controls on the map itself, so the corners and the buttons are in view together on phones.
          <div className={styles.drawBar}>
            <p aria-hidden="true">
              {mapZoom < MIN_DRAW_ZOOM ? t.zoomIn : T[lang].corners(draft.length)}
              {drawError ? ` · ${drawError}` : ""}
            </p>
            <button type="button" className={styles.drawPrimary} onClick={finishDrawing} aria-disabled={draft.length < 3 || undefined}>
              {t.finishField}
            </button>
            <button type="button" className={styles.drawSecondary} onClick={() => setDraft((d) => d.slice(0, -1))} aria-disabled={draft.length === 0 || undefined}>
              {t.undo}
            </button>
            <button
              type="button"
              className={styles.drawSecondary}
              onClick={() => {
                setDraft([]);
                setDrawing(false);
              }}
            >
              {t.cancel}
            </button>
          </div>
        )}
        {!(points.state === "ready" && points.data.length > 0) && (
          <div className={styles.mapPlaceholder}>{points.state === "error" ? t.mapUnavailable : t.loadingMap}</div>
        )}
      </div>


      {/* Floating over the map from 1280px; a block in the flow below that. */}
      {stepper && (
        <section id="season-picker" className={styles.top} aria-label={t.seasonPicker}>
          {stepper}
        </section>
      )}

      <main ref={seasonRef} className={`${styles.panel} ${styles.right}`} aria-label={t.results}>
        <p className="sr-only" role="status">
          {status}
        </p>
        {example && selectedPoint ? (
          <div className={styles.exampleBanner} role="note">
            <p><strong>{t.exampleTitle(placeLabel(lang, selectedPoint.id, selectedPoint.label))}</strong> {t.exampleText}</p>
            <button type="button" className={styles.changeLocation} onClick={focusPlaces}>{t.exampleButton}</button>
          </div>
        ) : selectedPoint && (
          <button type="button" className={styles.changeLocation} onClick={changeLocation}>{t.changeLocation}</button>
        )}
        <Tabs tabs={TABS} active={tab} onChange={setTab} idPrefix="results" label={t.results} />
        <div role="tabpanel" tabIndex={0} id="results-panel-season" aria-labelledby="results-tab-season" hidden={tab !== "season"}>
          <h2 className="sr-only">{t.yourSeason}</h2>
          {seasonPanel}
        </div>
        <div role="tabpanel" tabIndex={0} id="results-panel-rotations" aria-labelledby="results-tab-rotations" hidden={tab !== "rotations"}>
          {series && series.state !== "error" ? (
            <>
              {readyData && ffy.length > 0 && (
                <SowingCheck ffy={ffy} lat={readyData.lat} input={sowing} onChange={setSowing} defaultDays={defaultDays} />
              )}
              <RotationSection series={readyData} input={rotation} onChange={setRotation} />
              {readyData && summary && !example && <ShareBar url={shareUrl} />}
            </>
          ) : (
            <p className={styles.muted}>{t.chooseFirstCrops}</p>
          )}
        </div>
        <div role="tabpanel" tabIndex={0} id="results-panel-data" aria-labelledby="results-tab-data" hidden={tab !== "data"}>
          <div className={styles.sourcesIntro}>
            <h2 className={styles.healthTitle}>{t.sourcesTitle}</h2>
            <p>{t.sourcesIntro}</p>
            <ul>
              {t.sourcesMain(readyData ? fullDate(lang, readyData.start) : null).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <details className={styles.more}>
            <summary>{t.adviceSources}</summary>
            <ul className={styles.sources}>
              {(Object.keys(ACTION_SOURCES) as ActionSourceTag[]).map((tag) => (
                <li key={tag} id={`src-${tag}`}>
                  [{tag}]{" "}
                  <a href={ACTION_SOURCES[tag].url} target="_blank" rel="noreferrer">
                    {ACTION_SOURCES[tag].title}
                  </a>
                  , {t.read} <span className={styles.nowrap}>{fullDate(lang, ACTION_SOURCES[tag].read)}</span>.
                </li>
              ))}
            </ul>
          </details>
          <details className={styles.more}>
            <summary>{t.cropSources}</summary>
            <ul className={styles.sources}>
              {(Object.keys(CROP_SOURCES) as SourceTag[]).map((tag) => (
                <li key={tag} id={`src-${tag}`}>
                  [{tag}]{" "}
                  <a href={CROP_SOURCES[tag].url} target="_blank" rel="noreferrer">
                    {CROP_SOURCES[tag].title}
                  </a>
                  , {t.read} <span className={styles.nowrap}>{fullDate(lang, CROP_SOURCES[tag].read)}</span>.
                </li>
              ))}
            </ul>
          </details>
          <details className={styles.more}>
            <summary>{t.landSources}</summary>
            <div className={styles.sources}>
              <LandSources readLabel={t.read} />
            </div>
          </details>
          <DataMethod series={readyData} />
        </div>
      </main>

      {series?.state === "loading" && (
        <div className={styles.toast} aria-hidden="true">
          <span className={styles.spinner} />
          {t.loadingPower}
        </div>
      )}
    </div>
    </>
  );
}

/**
 * Technical message of a failed load, kept for the closed "More" under the plain sentence (loadError), so the
 * farmer reads plain words and an agronomist or developer can still see what went wrong.
 */
/** True when the failure looks like no connection (fetch failed), not a bad answer from the server. */
function isNetworkError(message: string): boolean {
  return /could not reach|failed to fetch|networkerror|load failed|network request failed/i.test(message) || !navigator.onLine;
}

function errorDetail(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
