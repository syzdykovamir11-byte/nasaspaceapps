"use client";

import { useId, useState } from "react";
import { copy, useLang } from "@/lib/i18n/lang";
import { loadSettlements, searchSettlements, type Settlement } from "@/lib/places/search";
import styles from "./PlaceSearch.module.css";

const T = copy(
  {
    label: "Find your village or town",
    placeholder: "For example: Fedorovka",
    loading: "Loading the list…",
    none: "Nothing found. Try another spelling, or draw your field on the map.",
    loadError: "Could not load the list of villages. Check the internet and try again.",
    myLocation: "My location",
    locating: "Finding you…",
    denied: "Location access was not allowed. Find your village or draw your field instead.",
    noLocation: "Could not get your location. Find your village or draw your field instead.",
    outside: "Your location is outside the area this tool covers.",
    region: { akmola: "Akmola region", kostanay: "Kostanay region", north: "North Kazakhstan region" },
    myPlace: "My location",
    near: (km: number, town: string) => `about ${km} km from ${town}`,
    source: (d: string) => `Village list: GeoNames, ${d}. Weather is checked online for the chosen point.`,
  },
  {
    label: "Найти своё село или город",
    placeholder: "Например: Федоровка",
    loading: "Загружаем список…",
    none: "Ничего не найдено. Попробуйте другое написание или нарисуйте поле на карте.",
    loadError: "Не удалось загрузить список сёл. Проверьте интернет и попробуйте снова.",
    myLocation: "Моё местоположение",
    locating: "Ищем вас…",
    denied: "Доступ к местоположению не разрешён. Найдите село или нарисуйте поле.",
    noLocation: "Не удалось определить местоположение. Найдите село или нарисуйте поле.",
    outside: "Вы находитесь вне района, который охватывает инструмент.",
    region: { akmola: "Акмолинская обл.", kostanay: "Костанайская обл.", north: "Северо-Казахстанская обл." },
    myPlace: "Моё местоположение",
    near: (km: number, town: string) => `около ${km} км от г. ${town}`,
    source: (d: string) => `Список сёл: GeoNames, ${d}. Погода для выбранной точки загружается из интернета.`,
  },
  {
    label: "Ауылыңызды немесе қалаңызды табыңыз",
    placeholder: "Мысалы: Федоровка",
    loading: "Тізім жүктеліп жатыр…",
    none: "Ештеңе табылмады. Басқаша жазып көріңіз немесе алқапты картаға сызыңыз.",
    loadError: "Ауылдар тізімі жүктелмеді. Интернетті тексеріп, қайталаңыз.",
    myLocation: "Менің орным",
    locating: "Сізді іздеп жатырмыз…",
    denied: "Орынды анықтауға рұқсат берілмеді. Ауылды табыңыз немесе алқапты сызыңыз.",
    noLocation: "Орныңыз анықталмады. Ауылды табыңыз немесе алқапты сызыңыз.",
    outside: "Сіз құрал қамтитын аймақтан тыссыз.",
    region: { akmola: "Ақмола обл.", kostanay: "Қостанай обл.", north: "Солтүстік Қазақстан обл." },
    myPlace: "Менің орным",
    near: (km: number, town: string) => `${town} қаласынан шамамен ${km} км`,
    source: (d: string) => `Ауылдар тізімі: GeoNames, ${d}. Таңдалған нүктенің ауа райы интернеттен жүктеледі.`,
  },
);

// Same area as the typed-coordinates check: northern Kazakhstan and its neighbours.
const IN_AREA = (lat: number, lon: number) => lat >= 40 && lat <= 64 && lon >= 40 && lon <= 95;

/** Village search (offline list) and "My location" (browser geolocation, asks permission). */
export function PlaceSearch({ onPick }: { onPick: (name: string, lat: number, lon: number) => void }) {
  const lang = useLang();
  const t = T[lang];
  const id = useId();
  const [q, setQ] = useState("");
  const [list, setList] = useState<{ places: Settlement[]; downloaded: string } | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [geo, setGeo] = useState<{ busy: boolean; msg: string | null }>({ busy: false, msg: null });

  // Load the list on the first keystroke, not at page start.
  const ensureList = () => {
    if (list || state === "loading") return;
    setState("loading");
    loadSettlements()
      .then((f) => {
        setList({ places: f.places, downloaded: f.downloaded });
        setState("idle");
      })
      .catch(() => setState("error"));
  };

  const results = list ? searchSettlements(list.places, q) : [];
  const nameOf = (p: Settlement) => (lang === "en" ? p.en : p[lang]);

  const locate = () => {
    if (geo.busy) return;
    if (!("geolocation" in navigator)) {
      setGeo({ busy: false, msg: t.noLocation });
      return;
    }
    setGeo({ busy: true, msg: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Rounded to 0.01° (about 1 km): the weather grid cell is tens of km wide, and the share link stays vague.
        const lat = Math.round(pos.coords.latitude * 100) / 100;
        const lon = Math.round(pos.coords.longitude * 100) / 100;
        if (!IN_AREA(lat, lon)) {
          setGeo({ busy: false, msg: t.outside });
          return;
        }
        setGeo({ busy: false, msg: null });
        onPick(t.myPlace, lat, lon);
      },
      (err) => setGeo({ busy: false, msg: err.code === err.PERMISSION_DENIED ? t.denied : t.noLocation }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };

  return (
    <div className={styles.box}>
      <label htmlFor={`${id}-q`} className={styles.label}>{t.label}</label>
      <input
        id={`${id}-q`}
        type="search"
        className={styles.input}
        value={q}
        placeholder={t.placeholder}
        autoComplete="off"
        onChange={(e) => {
          setQ(e.target.value);
          if (e.target.value) ensureList();
        }}
        aria-describedby={`${id}-status`}
      />
      <p id={`${id}-status`} className={styles.status} role="status">
        {q.trim().length >= 2 && (state === "loading" ? t.loading : state === "error" ? t.loadError : list && results.length === 0 ? t.none : "")}
      </p>
      {results.length > 0 && (
        <ul className={styles.results}>
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={styles.result}
                onClick={() => {
                  onPick(nameOf(p), p.lat, p.lon);
                  setQ("");
                }}
              >
                <span>{nameOf(p)}</span>
                <span className={styles.region}>
                  {t.region[p.region]}
                  {p.near && <>, {t.near(p.near.km, lang === "en" ? p.near.en : p.near[lang])}</>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list && q.trim().length >= 2 && <p className={styles.source}>{t.source(list.downloaded)}</p>}
      <button type="button" className={styles.locate} onClick={locate} aria-disabled={geo.busy || undefined}>
        {geo.busy ? t.locating : t.myLocation}
      </button>
      {geo.msg && <p className={styles.status} role="status">{geo.msg}</p>}
    </div>
  );
}
