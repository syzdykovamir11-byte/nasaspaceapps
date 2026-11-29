/**
 * Official land-condition figures for the three northern regions, from Kazakhstan's environmental and
 * sustainable-development reporting. Every number was read in the source document on 2026-11-26 and checked a
 * second time against it (see data/land/README.md for the exact rows and quotes). Nothing here is estimated.
 *
 * These are region-wide totals, not figures for one field.
 */

export type LandSourceTag = "L1" | "L2" | "L3";

export const LAND_SOURCES: Record<LandSourceTag, { title: string; titleRu: string; publisher: string; url: string; read: string }> = {
  L1: {
    title: "National Report on the State of the Environment and the Use of Natural Resources of Kazakhstan for 2022, Table 5.4 (eroded agricultural land as of 1 Nov 2022) and the regional land sections",
    titleRu: "Национальный доклад о состоянии окружающей среды и об использовании природных ресурсов РК за 2022 год, табл. 5.4 (эродированные с/х угодья на 01.11.2022) и разделы о землях областей",
    publisher: "Ministry of Ecology and Natural Resources of Kazakhstan (ecogosfond.kz)",
    url: "https://ecogosfond.kz/wp-content/uploads/2023/12/NDSOS-2022-RUS-gotov1-1.pdf",
    read: "2026-11-26",
  },
  L2: {
    title: "UNCCD data dashboard, Kazakhstan: proportion of degraded land (SDG 15.3.1), from Kazakhstan's 2022 national report",
    titleRu: "Панель данных UNCCD, Казахстан: доля деградированных земель (ЦУР 15.3.1), по национальному отчёту Казахстана 2022 года",
    publisher: "UNCCD",
    url: "https://data.unccd.int/country-overview?country=KAZ",
    read: "2026-11-26",
  },
  L3: {
    title: "SDG indicator 15.3.1 data file (monitoring of the Sustainable Development Goals to 2030, Goal 15)",
    titleRu: "Файл данных индикатора ЦУР 15.3.1 (мониторинг Целей устойчивого развития до 2030 года, Цель 15)",
    publisher: "Bureau of National Statistics of Kazakhstan (stat.gov.kz); compiled by the Committee for Land Resources Management",
    url: "https://stat.gov.kz/upload/medialibrary/fc2/qt81w3fjihoxykif4vuylo8c5w9wz95q/15.3.1%20%D1%80%D1%83%D1%81.xlsx",
    read: "2026-11-26",
  },
};

export type RegionId = "akmola" | "kostanay" | "north-kazakhstan";

export interface RegionLand {
  id: RegionId;
  name: string;
  nameRu: string;
  nameKk: string;
  /** Eroded agricultural land, thousand ha, as of 1 Nov 2022 [L1, Table 5.4]. */
  erodedAgri: number;
  /** Of which water-eroded / wind-eroded, thousand ha [L1]. */
  erodedAgriWater: number;
  erodedAgriWind: number;
  /** Eroded arable land, thousand ha [L1]. */
  erodedArable: number;
  /** Eroded arable land by degree: slight, and medium plus strong, thousand ha [L1]. */
  erodedArableSlight: number;
  erodedArableStrong: number;
  /** Arable land area in 2022, thousand ha [L1, regional land section]; null when the report does not give it. */
  arable: number | null;
}

export const REGION_LAND: Record<RegionId, RegionLand> = {
  akmola: {
    id: "akmola",
    name: "Akmola region",
    nameRu: "Акмолинская область",
    nameKk: "Ақмола облысы",
    erodedAgri: 571.6,
    erodedAgriWater: 562,
    erodedAgriWind: 9.6,
    erodedArable: 352.2,
    erodedArableSlight: 317.9,
    erodedArableStrong: 34.3,
    arable: 6087.5,
  },
  kostanay: {
    id: "kostanay",
    name: "Kostanay region",
    nameRu: "Костанайская область",
    nameKk: "Қостанай облысы",
    erodedAgri: 769.9,
    erodedAgriWater: 158.7,
    erodedAgriWind: 611.2,
    erodedArable: 93.5,
    erodedArableSlight: 77.5,
    erodedArableStrong: 16,
    arable: null,
  },
  "north-kazakhstan": {
    id: "north-kazakhstan",
    name: "North Kazakhstan region",
    nameRu: "Северо-Казахстанская область",
    nameKk: "Солтүстік Қазақстан облысы",
    erodedAgri: 56,
    erodedAgriWater: 56,
    erodedAgriWind: 0,
    erodedArable: 28,
    erodedArableSlight: 23.7,
    erodedArableStrong: 4.3,
    arable: 4959.5,
  },
};

/** National context [L2]: share of land degraded in 2019, as Kazakhstan reported to the UNCCD in 2022. */
export const KZ_DEGRADED_SHARE_2019 = 21.31;

/** Which region each demo place lies in (team decision; the Astana point is in the Akmola area). */
export const PLACE_REGION: Record<string, RegionId> = {
  astana: "akmola",
  kokshetau: "akmola",
  kostanay: "kostanay",
  petropavl: "north-kazakhstan",
};

/** Share of arable land that is eroded, in % with one decimal (our calculation from two L1 figures), or null. */
export function erodedArableShare(r: RegionLand): number | null {
  if (!r.arable) return null;
  return Math.round((r.erodedArable / r.arable) * 1000) / 10;
}
