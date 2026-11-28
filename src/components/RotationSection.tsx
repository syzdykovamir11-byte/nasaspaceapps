"use client";

import { useMemo, useState } from "react";
import { CROP_BY_ID, CROPS, SOURCES, type SourceTag } from "@/lib/crops/crops";
import { frostFreeByYear } from "@/lib/crops/frost";
import { formatDoy, frostDates } from "@/lib/crops/frostDates";
import { buildOptions, daysFor, WATER_SAME_MM, type CropFit, type FarmerDays, type OptionKind, type Priority, type RotationOption } from "@/lib/crops/rotation";
import { median } from "@/lib/indices/rank";
import { cellSizeKm } from "@/lib/power/grid";
import type { PowerSeries } from "@/lib/power/types";
import { buildFacts } from "@/lib/ai/summary";
import { RotationSummary } from "./RotationSummary";
import { copy, useLang, type Lang } from "@/lib/i18n/lang";
import { cropName, OPTION_TITLE, placeLabel, plural, WATER_WORD } from "@/lib/i18n/format";
import styles from "./RotationSection.module.css";

export const ROTATION_YEARS = 3;

export interface RotationInput {
  years: (string | null)[];
  priority: Priority;
  /** Days from sowing to harvest the farmer typed, by crop id. */
  days: FarmerDays;
}

const PRIORITY_IDS: Priority[] = ["soil", "water"];

const MIN_DAYS = 30;
const MAX_DAYS = 365;

const yearsN = (lang: Lang, n: number) => plural(lang, n, lang === "en" ? ["year", "years"] : ["года", "лет", "лет"]);
const daysN = (lang: Lang, n: number) => plural(lang, n, lang === "en" ? ["day", "days"] : ["дня", "дней", "дней"]);
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Plain option titles for the screen only. OPTION_TITLE in format.ts stays as it is, because buildFacts
 * sends it to the AI summary and those facts must not change.
 */
const DISPLAY_TITLE: Record<Lang, Record<OptionKind, string>> = {
  en: {
    current: OPTION_TITLE.en.current,
    legume: "Add pea or another legume",
    water: OPTION_TITLE.en.water,
    season: "A crop that more often has enough frost-free days",
    family: "Don't sow related crops one after another",
  },
  ru: {
    current: OPTION_TITLE.ru.current,
    legume: "Добавить горох или другую бобовую",
    water: OPTION_TITLE.ru.water,
    season: "Культура, которой чаще хватает дней без заморозков",
    family: "Не сеять родственные культуры подряд",
  },
};

const T = copy(
  {
    priority: { soil: "Improve soil", water: "Save water" } as Record<Priority, string>,
    title: DISPLAY_TITLE.en,
    source: (tag: string, title: string) => `Source ${tag}: ${title}`,
    days: "days",
    compare: "Compare rotations",
    noYear: "There is no complete year of temperature data for this place, so the season check is not available.",
    currentRotation: "Your current crop rotation",
    year: (i: number) => `Year ${i}`,
    chooseCrop: "Choose a crop",
    mattersMost: "What matters most to you?",
    optionalDays: "Optional: days from sowing to harvest",
    howManyDays: "How many days from sowing to harvest?",
    filledFao: "Filled in from FAO guide values",
    changeThem: "Change them to fit your varieties.",
    chooseLocation: "Choose a location to compare rotations.",
    chooseEach: "Choose a crop for each year to compare up to three rotations.",
    result: "Your result",
    noAlt: "No alternative found for these crops. See the questions at the bottom.",
    oneAlt: "Only 1 alternative found for these crops.",
    questions: "Questions",
    ffQ: "How many days are there between frosts here?",
    ffTypicalA: "Typically ",
    ffTypicalB: (med: number) => `${med} ${daysN("en", med)}`,
    ffTypicalC: (min: number, max: number, period: string) => ` (median), from ${min} to ${max} days (${period}, NASA POWER).`,
    ff9: (s: string, a: string) => ` In 9 of 10 years the last spring frost was by ${s} and the first autumn frost came on or after ${a}.`,
    ffHow:
      "Counted from the last day below 0 °C before 15 July to the first one on or after 15 July, using daily minimum air temperature at 2 m, averaged over the grid cell. This is air frost over a wide area, not ground frost in your field.",
    ffNoFrost: (n: number, total: number) =>
      ` In ${n} of ${total} years there was no spring or no autumn frost; the season is then counted from 1 January or to 31 December.`,
    daysQ: "Where do the days from sowing to harvest come from?",
    daysA1: "We start from FAO's global guide, which FAO calls a rough approximation and says local values are better",
    daysA2:
      "You can change them to what your own varieties need under “Optional: days from sowing to harvest”. The tool then counts how many past years had at least that many frost-free days here.",
    waterQ: "Why is there no lower-water option?",
    waterA:
      "Either no crop in our table has a lower FAO water need than yours without repeating an option already shown, or that option was not among the two chosen for your priority",
    fewerQ: "Why are there fewer than 3 options?",
    fewerA: "Our rules need FAO growing periods or water values, and some crops in the list do not have them",
    cropDataQ: "Where does the crop data come from?",
    read: "read",
    changeText: (i: number, to: string, from: string) => `Year ${i}: ${from} → ${to}`,
    chipFrost: (atMost: boolean, n: number, total: number) => `Enough frost-free days: ${atMost ? "at most " : ""}${n} of ${total} years`,
    chipFrostUnknown: "Enough frost-free days: not known",
    chipWater: (w: keyof (typeof WATER_WORD)["en"]) =>
      ({ less: "Needs less water than now", "about the same": "About the same water as now", more: "Needs more water than now", unknown: "Water need: not known" })[w],
    addsN: "May add nitrogen to the soil",
    noN: "Adds no nitrogen",
    tapOption: (period: string) =>
      `Tap an option to see why. Frost dates: NASA POWER, ${period}. Crop data: FAO guide (Food and Agriculture Organization of the UN)`,
    notUsed: (min: number, max: number, cur: string) => `Not used: enter whole days from ${min} to ${max}. Still using ${cur}.`,
    noValue: "no value",
    faoGuide: (r: string, mine: boolean) => `FAO guide: ${r}${mine ? " · using your value" : ""}`,
    usingYours: "Using your value (FAO lists no period)",
    noPeriod: "FAO lists no period; enter yours to include this crop",
    wholeDays: (min: number, max: number) => `. Whole days, ${min}–⁠${max}.`,
    needs: (d: number, mine: boolean) => `, needs ${d} days (${mine ? "your value" : "FAO guide"})`,
    benefitLegume: (names: string) =>
      `Includes a nitrogen-fixing legume (${names}). The amount fixed varies widely and depends mostly on growing conditions`,
    benefitWater: (to: string, from: string) => `${to} has a lower FAO water need than ${from} (guide values for irrigated crops)`,
    benefitRoots: "Mixes shallower and deeper rooting crops",
    byYear: "Crops by year",
    changed: " (changed)",
    why: "Why: ",
    whyCurrent: "This is what you grow now. The other options are compared with it.",
    swap: (to: string, from: string, i: number) => `Year ${i}: ${from} → ${to}.`,
    reasonLegume: (to: string) => ` ${capitalize(to)} is a legume; it may add nitrogen to the soil.`,
    reasonWater: (to: string, from: string, less: boolean) =>
      less
        ? ` ${capitalize(to)} needs less water than ${from} (FAO guide).`
        : ` ${capitalize(to)} has a slightly lower water need than ${from} in the FAO guide.`,
    reasonSeason: (to: string, from: string) => ` ${capitalize(to)} had enough frost-free days in more past years than ${from}.`,
    reasonFamily: (to: string) => ` Here related crops came one after another; ${to} is from another family.`,
    more: "More details",
    ruleLegume: "Our rule: where a cereal follows a cereal, put in a legume, a crop that adds nitrogen to the soil.",
    ruleWater: "Our rule: swap the crop with the highest FAO water need for the crop in our table with the lowest",
    ruleFamily: "Our rule: where one crop family follows itself, put a crop from another family in that slot",
    ruleFamilyEnd: " Whether this helps against pests or disease on your farm is for your agronomist to judge; this tool has no pest data.",
    ruleSeason:
      "Our rule: swap the crop whose days from sowing to harvest fit between the frosts in the fewest years for the crop that fits in the most years",
    legumesLeftOut: " (legumes left out, as they have their own option)",
    factEvery: "Years with enough frost-free days for every crop",
    factUnknown: "Unknown: no days from sowing to harvest for these crops",
    factAtMost: (n: number, total: number, period: string, names: string) => `At most ${n} of ${total} years (${period}); no data for ${names}`,
    factFits: (n: number, total: number, period: string) => `${n} of ${total} years (${period})`,
    hardest: (name: string) => `Takes longest to grow: ${name}`,
    longEnoughFor: (name: string) => `${capitalize(name)}: enough frost-free days`,
    unknown: "Unknown",
    nOfYears: (n: number, total: number) => `${n} of ${total} years`,
    waterNeed: (pair: string | null) => `Water need${pair ? `: ${pair}` : " vs now"}`,
    vs: (a: string, b: string) => `${a} vs ${b}`,
    waterUnknown: "Unknown (no FAO value for one of them)",
    perSeason: "per season",
    irrigatedShort: "(FAO, for irrigated fields)",
    waterHow: (mm: number) =>
      `FAO guide values for irrigated crops, compared by the middle of each range; under ${mm} mm apart counts as “about the same” (our choice).`,
    addsNTitle: "May add nitrogen to the soil",
    yes: (names: string) => `Yes (${names})`,
    no: "No",
    caveat: "Frost here means air below 0 °C over the area around the point (NASA POWER). Many crops survive a light frost.",
    evidence: "Evidence",
    faoPeriod: (r: string) => `FAO total growing period ${r}`,
    noFaoPeriod: "no growing period listed by FAO",
    usingDays: (d: number, mine: boolean, n: number, total: number) =>
      `Using ${d} days (${mine ? "your value" : "the shortest FAO value"}), the days between frosts were at least that many in ${n} of ${total} years (NASA POWER).`,
    waterIrrigated: (r: string) => `Water need ${r} per season for an irrigated crop`,
    rooting: (r: string) => `Rooting depth ${r}`,
    sask: (name: string, pct: number, r: string) => `${name}: in Saskatchewan, ${pct}% of plant nitrogen comes from the air and ${r} is fixed`,
    benefits: "Possible benefits",
    noBenefit: "No benefit can be shown from the data in this tool.",
    notKnow: "What this tool does not know",
    nk1: "FAO values are rough global guide values, not local measurements",
    nk2: "Nitrogen values come from Saskatchewan, Canada, not from Kazakhstan. We use them as a stand-in; this is our choice and needs checking.",
    nk3: "No data on your soil, pests, diseases, prices, markets, sowing dates or equipment, so income cannot be compared.",
    nkWater: (names: string) => `No FAO water value for ${names}.`,
    nkDays: (names: string) => `No days from sowing to harvest for ${names}, so the between-frosts check skips it. You can enter your own value above.`,
    nk4: "Fitting between the frosts does not mean the crop will succeed: sowing date, soil moisture and heat also matter.",
    nkFallow: "No source on the effects of fallow has been read for this tool.",
    nkArea: (cell: string) => `The weather data describes an area of about ${cell}, not your field.`,
    ask: "Ask your agronomist",
    ask1: "Crops differ in how much frost they tolerate. This check simply uses 0 °C, which is strict for some crops.",
    ask2: "How many days from sowing to harvest your varieties need here.",
    ask3: "Which varieties and sowing dates fit your farm.",
    ask4: (what: string | null) => `Whether there is a market and a fair price for ${what ?? "these crops"} near you.`,
    ask5: "FAO water needs are for irrigated crops. Use them only to compare crops with each other.",
    mm: "mm",
    m: "m",
    kgNha: "kg N/ha",
  },
  {
    priority: { soil: "Улучшить почву", water: "Сэкономить воду" } as Record<Priority, string>,
    title: DISPLAY_TITLE.ru,
    source: (tag: string, title: string) => `Источник ${tag}: ${title}`,
    days: "дней",
    compare: "Сравнение севооборотов",
    noYear: "Для этого места нет ни одного полного года температурных данных, поэтому проверка сезона недоступна.",
    currentRotation: "Ваш текущий севооборот",
    year: (i: number) => `Год ${i}`,
    chooseCrop: "Выберите культуру",
    mattersMost: "Что для вас важнее всего?",
    optionalDays: "Необязательно: дней от посева до уборки",
    howManyDays: "Сколько дней от посева до уборки?",
    filledFao: "Заполнено по справочным значениям FAO",
    changeThem: "Измените их под свои сорта.",
    chooseLocation: "Выберите место, чтобы сравнить севообороты.",
    chooseEach: "Выберите культуру на каждый год, чтобы сравнить до трёх севооборотов.",
    result: "Ваш результат",
    noAlt: "Для этих культур альтернатива не найдена. Смотрите вопросы внизу.",
    oneAlt: "Для этих культур найдена только 1 альтернатива.",
    questions: "Вопросы",
    ffQ: "Сколько дней между заморозками здесь?",
    ffTypicalA: "Обычно ",
    ffTypicalB: (med: number) => `${med} ${plural("ru", med, ["день", "дня", "дней"])}`,
    ffTypicalC: (min: number, max: number, period: string) => ` (медиана), от ${min} до ${max} ${daysN("ru", max)} (${period}, NASA POWER).`,
    ff9: (s: string, a: string) => ` В 9 годах из 10 последний весенний заморозок был не позже ${s}, а первый осенний — ${a} или позже.`,
    ffHow:
      "Считается от последнего дня ниже 0 °C до 15 июля до первого такого дня 15 июля или позже, по суточному минимуму температуры воздуха на высоте 2 м, в среднем по ячейке сетки. Это заморозок в воздухе над большой территорией, а не заморозок на почве вашего поля.",
    ffNoFrost: (n: number, total: number) =>
      ` В ${n} из ${total} ${yearsN("ru", total)} не было весеннего или осеннего заморозка; тогда сезон считается от 1 января или до 31 декабря.`,
    daysQ: "Откуда берутся дни от посева до уборки?",
    daysA1: "Мы берём глобальный справочник FAO; сама FAO называет его грубым приближением и советует использовать местные значения",
    daysA2:
      "Вы можете заменить их значениями для своих сортов в разделе «Необязательно: дней от посева до уборки». Затем инструмент считает, во скольких прошлых годах здесь было не меньше стольких безморозных дней.",
    waterQ: "Почему нет варианта с меньшей потребностью в воде?",
    waterA:
      "Либо ни у одной культуры в нашей таблице нет меньшей потребности в воде по FAO без повтора уже показанного варианта, либо этот вариант не попал в два, выбранных под ваш приоритет",
    fewerQ: "Почему вариантов меньше 3?",
    fewerA: "Нашим правилам нужны периоды вегетации или потребность в воде по FAO, а для некоторых культур в списке их нет",
    cropDataQ: "Откуда данные о культурах?",
    read: "прочитано",
    changeText: (i: number, to: string, from: string) => `Год ${i}: ${from} → ${to}`,
    chipFrost: (atMost: boolean, n: number, total: number) =>
      `Хватает дней без заморозков: ${atMost ? "не больше " : ""}${n} из ${total} ${yearsN("ru", total)}`,
    chipFrostUnknown: "Хватает дней без заморозков: неизвестно",
    chipWater: (w: keyof (typeof WATER_WORD)["en"]) =>
      ({ less: "Нужно меньше воды, чем сейчас", "about the same": "Воды примерно столько же", more: "Нужно больше воды, чем сейчас", unknown: "Потребность в воде неизвестна" })[w],
    addsN: "Может добавить почве азот",
    noN: "Не даёт почве азот",
    tapOption: (period: string) =>
      `Нажмите на вариант, чтобы узнать почему. Даты заморозков: NASA POWER, ${period}. Данные о культурах: справочник FAO (продовольственная организация ООН)`,
    notUsed: (min: number, max: number, cur: string) => `Не принято: введите целое число дней от ${min} до ${max}. Пока используется ${cur}.`,
    noValue: "без значения",
    faoGuide: (r: string, mine: boolean) => `Справочник FAO: ${r}${mine ? " · используется ваше значение" : ""}`,
    usingYours: "Используется ваше значение (у FAO периода нет)",
    noPeriod: "У FAO периода нет; введите своё, чтобы учесть эту культуру",
    wholeDays: (min: number, max: number) => `. Целые дни, ${min}–⁠${max}.`,
    needs: (d: number, mine: boolean) => `, нужно ${d} ${plural("ru", d, ["день", "дня", "дней"])} (${mine ? "ваше значение" : "справочник FAO"})`,
    benefitLegume: (names: string) =>
      `Есть бобовая культура, связывающая азот (${names}). Количество связанного азота сильно различается и зависит в основном от условий выращивания`,
    benefitWater: (to: string, from: string) =>
      `У культуры «${to}» потребность в воде по FAO ниже, чем у культуры «${from}» (справочные значения для орошаемых культур)`,
    benefitRoots: "Сочетает культуры с более мелкими и более глубокими корнями",
    byYear: "Культуры по годам",
    changed: " (изменено)",
    why: "Почему: ",
    whyCurrent: "Это то, что вы выращиваете сейчас. Остальные варианты сравниваются с ним.",
    swap: (to: string, from: string, i: number) => `Год ${i}: ${from} → ${to}.`,
    reasonLegume: (to: string) => ` Бобовая культура «${to}» может добавить почве азот.`,
    reasonWater: (to: string, from: string, less: boolean) =>
      less
        ? ` Культуре «${to}» нужно меньше воды, чем культуре «${from}» (справочник FAO).`
        : ` По справочнику FAO культуре «${to}» нужно чуть меньше воды, чем культуре «${from}».`,
    reasonSeason: (to: string, from: string) =>
      ` Культуре «${to}» в прошлые годы чаще хватало дней без заморозков, чем культуре «${from}».`,
    reasonFamily: (to: string) => ` Здесь родственные культуры шли подряд; «${to}» — из другого семейства.`,
    more: "Подробнее",
    ruleLegume: "Наше правило: где зерновая идёт после зерновой, поставить бобовую — культуру, которая добавляет азот в почву.",
    ruleWater: "Наше правило: заменить культуру с наибольшей потребностью в воде по FAO на культуру из нашей таблицы с наименьшей",
    ruleFamily: "Наше правило: где одно семейство культур идёт само за собой, поставить на это место культуру другого семейства",
    ruleFamilyEnd: " Помогает ли это против вредителей или болезней в вашем хозяйстве, решать агроному; данных о вредителях в инструменте нет.",
    ruleSeason:
      "Наше правило: заменить культуру, у которой дни от посева до уборки укладываются между заморозками в наименьшем числе лет, на культуру, которая укладывается в наибольшем",
    legumesLeftOut: " (бобовые не рассматривались, у них свой вариант)",
    factEvery: "Годы, когда всем культурам хватило дней без заморозков",
    factUnknown: "Неизвестно: для этих культур нет дней от посева до уборки",
    factAtMost: (n: number, total: number, period: string, names: string) =>
      `Не больше ${n} из ${total} ${yearsN("ru", total)} (${period}); нет данных для: ${names}`,
    factFits: (n: number, total: number, period: string) => `${n} из ${total} ${yearsN("ru", total)} (${period})`,
    hardest: (name: string) => `Дольше всех растёт: ${name}`,
    longEnoughFor: (name: string) => `${capitalize(name)}: хватает дней без заморозков`,
    unknown: "Неизвестно",
    nOfYears: (n: number, total: number) => `${n} из ${total} ${yearsN("ru", total)}`,
    waterNeed: (pair: string | null) => `Потребность в воде${pair ? `: ${pair}` : " по сравнению с текущим"}`,
    vs: (a: string, b: string) => `${a} / ${b}`,
    waterUnknown: "Неизвестно (у FAO нет значения для одной из культур)",
    perSeason: "за сезон",
    irrigatedShort: "(FAO, для поливных полей)",
    waterHow: (mm: number) =>
      `Справочные значения FAO для орошаемых культур, сравниваются по середине каждого диапазона; разница меньше ${mm} мм считается «примерно столько же» (наш выбор).`,
    addsNTitle: "Может добавить почве азот",
    yes: (names: string) => `Да (${names})`,
    no: "Нет",
    caveat: "Заморозок — воздух ниже 0 °C по округе вокруг точки (NASA POWER). Многие культуры переносят лёгкий заморозок.",
    evidence: "Доказательства",
    faoPeriod: (r: string) => `Общий период вегетации по FAO ${r}`,
    noFaoPeriod: "период вегетации у FAO не указан",
    usingDays: (d: number, mine: boolean, n: number, total: number) =>
      `При ${d} ${plural("ru", d, ["дне", "днях", "днях"])} (${mine ? "ваше значение" : "наименьшее значение FAO"}) дней между заморозками было не меньше в ${n} из ${total} ${yearsN("ru", total)} (NASA POWER).`,
    waterIrrigated: (r: string) => `Потребность в воде ${r} за сезон для орошаемой культуры`,
    rooting: (r: string) => `Глубина корней ${r}`,
    sask: (name: string, pct: number, r: string) => `${name}: в Саскачеване ${pct}% азота растения поступает из воздуха, связывается ${r}`,
    benefits: "Возможная польза",
    noBenefit: "По данным этого инструмента пользу показать нельзя.",
    notKnow: "Чего этот инструмент не знает",
    nk1: "Значения FAO — грубые мировые справочные значения, а не местные измерения",
    nk2: "Значения по азоту взяты из Саскачевана (Канада), а не из Казахстана. Мы используем их как замену; это наш выбор, и его нужно проверить.",
    nk3: "Нет данных о вашей почве, вредителях, болезнях, ценах, рынках, сроках сева или технике, поэтому доход сравнить нельзя.",
    nkWater: (names: string) => `Нет значения FAO по воде для: ${names}.`,
    nkDays: (names: string) =>
      `Нет дней от посева до уборки для: ${names}, поэтому проверка между заморозками это пропускает. Вы можете ввести своё значение выше.`,
    nk4: "Если культура укладывается между заморозками, это не значит, что она удастся: важны и срок сева, и влажность почвы, и жара.",
    nkFallow: "Для этого инструмента не изучен ни один источник о влиянии пара.",
    nkArea: (cell: string) => `Погодные данные описывают участок около ${cell}, а не ваше поле.`,
    ask: "Спросите агронома",
    ask1: "Культуры по-разному переносят заморозки. Эта проверка просто берёт 0 °C, что для некоторых культур слишком строго.",
    ask2: "Сколько дней от посева до уборки нужно вашим сортам здесь.",
    ask3: "Какие сорта и сроки сева подходят вашему хозяйству.",
    ask4: (what: string | null) => `Есть ли рынок и справедливая цена на ${what ? `культуру «${what}»` : "эти культуры"} рядом с вами.`,
    ask5: "Потребность в воде по FAO дана для орошаемых культур. Используйте её только для сравнения культур между собой.",
    mm: "мм",
    m: "м",
    kgNha: "кг N/га",
  },
);


function Src({ tag }: { tag: SourceTag }) {
  const lang = useLang();
  return (
    <a href={`#src-${tag}`} className={styles.src} aria-label={T[lang].source(tag, SOURCES[tag].title)}>
      [{tag}]
    </a>
  );
}

// Word joiner after the dash and a no-break space before the unit keep "120–150 days" on one line.
const range = (r: readonly [number, number], unit: string) => `${r[0]}–\u2060${r[1]}\u00a0${unit}`;

interface Props {
  /** null while the place's data is loading or failed: the form stays, results wait. */
  series: PowerSeries | null;
  input: RotationInput;
  onChange: (next: RotationInput) => void;
}

export function RotationSection({ series, input, onChange }: Props) {
  const lang = useLang();
  const t = T[lang];
  const cn = (c: { id: string; name: string }) => cropName(lang, c);
  const { years, priority, days } = input;
  const setYears = (f: (ys: (string | null)[]) => (string | null)[]) => onChange({ ...input, years: f(years) });
  const setPriority = (p: Priority) => onChange({ ...input, priority: p });
  /** Returns false if the value was rejected. An empty field goes back to the FAO guide value. */
  const setDays = (id: string, raw: string): boolean => {
    const next: Record<string, number> = { ...days };
    const n = Number(raw);
    if (raw.trim() === "") delete next[id];
    else if (!Number.isInteger(n) || n < MIN_DAYS || n > MAX_DAYS) return false;
    else next[id] = n;
    onChange({ ...input, days: next });
    return true;
  };
  const chosenCrops = [...new Set(years.filter((y): y is string => y !== null))]
    .map((id) => CROP_BY_ID[id]!)
    .filter((c) => c.group !== "fallow");

  const ffy = useMemo(() => (series ? frostFreeByYear(series) : []), [series]);
  const lengths = useMemo(() => ffy.map((y) => y.frostFreeDays), [ffy]);
  const period = ffy.length ? `${ffy[0]!.year}–${ffy[ffy.length - 1]!.year}` : "";
  const dates = useMemo(() => frostDates(ffy), [ffy]);
  const noFrostYears = ffy.filter((y) => y.lastSpringFrost === null || y.firstAutumnFrost === null).length;

  const chosenKey = years.every((y) => y !== null) ? years.join(",") : null;
  const options = useMemo(
    () => (chosenKey && ffy.length ? buildOptions(chosenKey.split(","), priority, ffy, days) : null),
    [chosenKey, priority, ffy, days],
  );
  const cell = cellSizeKm(series?.lat ?? 0);
  const cellText = `${Math.round(cell.northSouth)} × ${Math.round(cell.eastWest)} ${lang === "en" ? "km" : "км"}`;

  return (
    <section aria-labelledby="rotations" className={styles.section}>
      <h2 id="rotations">{t.compare}</h2>
      {series && ffy.length === 0 && (
        <p className={styles.note}>
          {t.noYear}
        </p>
      )}

      <fieldset className={styles.fieldset}>
        <legend>{t.currentRotation}</legend>
        <div className={styles.selects}>
          {years.map((v, i) => (
            <label key={i} className={styles.selectLabel}>
              <span>{t.year(i + 1)}</span>
              <select
                value={v ?? ""}
                onChange={(e) => setYears((ys) => ys.map((y, j) => (j === i ? e.target.value || null : y)))}
              >
                <option value="">{t.chooseCrop}</option>
                {CROPS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {cn(c)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>{t.mattersMost}</legend>
        <div className={styles.radios}>
          {PRIORITY_IDS.map((id) => (
            <label key={id} className={styles.radio}>
              <input type="radio" name="priority" value={id} checked={priority === id} onChange={() => setPriority(id)} />
              {t.priority[id]}
            </label>
          ))}
        </div>
      </fieldset>

      {chosenCrops.length > 0 && (
        <details className={styles.details}>
          <summary>{t.optionalDays}</summary>
          <fieldset className={styles.fieldset}>
            <legend>{t.howManyDays}</legend>
            <p className={styles.hint}>
              {t.filledFao} <Src tag="C1" />. {t.changeThem}
            </p>
            <div className={styles.selects}>
              {chosenCrops.map((c) => (
                <DaysInput key={c.id} cropId={c.id} name={cn(c)} days={days} onCommit={setDays} />
              ))}
            </div>
          </fieldset>
        </details>
      )}

      {!series && <p className={styles.muted}>{t.chooseLocation}</p>}
      {series && !chosenKey && <p className={styles.muted}>{t.chooseEach}</p>}
      {options && (
        <>
          <h3 className={styles.stepTitle}>{t.result}</h3>
          {options.length === 1 && (
            <p className={styles.note}>{t.noAlt}</p>
          )}
          {options.length === 2 && <p className={styles.note}>{t.oneAlt}</p>}
          {series && <RotationSummary facts={buildFacts(options, period, placeLabel(lang, series.id, series.label), priority, lang, series.id)} />}
          <OptionList options={options} period={period} cellText={cellText} />
        </>
      )}

      <div className={styles.faq}>
        <h3 className={styles.stepTitle}>{t.questions}</h3>
        {lengths.length > 0 && (
          <details className={styles.details}>
            <summary>{t.ffQ}</summary>
            <p>
              {t.ffTypicalA}
              <strong>{t.ffTypicalB(Math.round(median(lengths)))}</strong>
              {t.ffTypicalC(Math.min(...lengths), Math.max(...lengths), period)}
              {dates && t.ff9(formatDoy(dates.spring9of10, lang), formatDoy(dates.autumn9of10, lang))}
            </p>
            <p className={styles.muted}>
              {t.ffHow}
              {noFrostYears > 0 && t.ffNoFrost(noFrostYears, ffy.length)}
            </p>
          </details>
        )}
        <details className={styles.details}>
          <summary>{t.daysQ}</summary>
          <p className={styles.muted}>
            {t.daysA1} <Src tag="C1" />. {t.daysA2}
          </p>
        </details>
        {options && !options.some((o) => o.kind === "water") && (
          <details className={styles.details}>
            <summary>{t.waterQ}</summary>
            <p className={styles.muted}>
              {t.waterA} <Src tag="C1" />.
            </p>
          </details>
        )}
        {options && options.length < 3 && (
          <details className={styles.details}>
            <summary>{t.fewerQ}</summary>
            <p className={styles.muted}>
              {t.fewerA} <Src tag="C1" />.
            </p>
          </details>
        )}
      </div>
    </section>
  );
}

/** One button per option; the card opens below it with a height animation. All start closed. */
function OptionList({ options, period, cellText }: { options: RotationOption[]; period: string; cellText: string }) {
  const lang = useLang();
  const t = T[lang];
  const cn = (c: { id: string; name: string }) => cropName(lang, c);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const changeText = (o: RotationOption) =>
    o.change
      ? t.changeText(o.change.index + 1, cn(o.change.to.crop), cn(o.change.from.crop))
      : o.evaluation.crops.map(cn).join(" → ");
  // The quick-comparison values, shown on every button so options compare without opening them.
  const chips = (o: RotationOption): string[] => {
    const known = o.evaluation.fits.filter((f) => f.fitsYears !== null);
    const worst = known.length ? known.reduce((a, b) => (b.fitsYears! < a.fitsYears! ? b : a)) : null;
    const unknown = o.evaluation.fits.some((f) => f.fitsYears === null && f.crop.group !== "fallow");
    return [
      worst ? t.chipFrost(unknown, worst.fitsYears!, worst.totalYears) : t.chipFrostUnknown,
      ...(o.kind === "current" ? [] : [t.chipWater(o.water)]),
      o.evaluation.legumes.length ? t.addsN : t.noN,
    ];
  };
  return (
    <div className={styles.optionList}>
      <p className={styles.glanceCaption}>
        {t.tapOption(period)} <Src tag="C1" />.
      </p>
      {options.map((o) => {
        const isOpen = open.has(o.kind);
        const panelId = `option-panel-${o.kind}`;
        return (
          <div key={o.kind} className={`${styles.optionItem} ${o.kind === "current" ? styles.current : ""}`}>
            <button
              type="button"
              className={styles.optionButton}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(o.kind)}
            >
              <span className={styles.optionText}>
                <span className={styles.optionTitle}>{t.title[o.kind]}</span>
                <span className={styles.optionLine}>{changeText(o)}</span>
                <span className={styles.chips}>
                  {chips(o).map((c) => (
                    <span key={c} className={styles.chip}>
                      {c}
                    </span>
                  ))}
                </span>
              </span>
              <svg className={styles.chevron} width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <polyline points="5,7.5 10,12.5 15,7.5" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
            <div id={panelId} className={styles.optionPanel} data-open={isOpen} inert={!isOpen}>
              <div className={styles.optionPanelInner}>
                <OptionCard option={o} period={period} cellText={cellText} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}


function DaysInput({ cropId, name, days, onCommit }: { cropId: string; name: string; days: FarmerDays; onCommit: (id: string, raw: string) => boolean }) {
  const lang = useLang();
  const t = T[lang];
  const crop = CROP_BY_ID[cropId]!;
  const current = daysFor(crop, days);
  const [error, setError] = useState(false);
  // Local draft so typing is free; it is checked on Enter or blur. The input is never remounted, so focus stays.
  const [draft, setDraft] = useState(current.days === null ? "" : String(current.days));
  const inputId = `days-${cropId}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const commit = () => {
    const ok = onCommit(cropId, draft);
    setError(!ok);
    if (!ok) setDraft(current.days === null ? "" : String(current.days));
    else if (draft.trim() === "") setDraft(crop.growingDays ? String(crop.growingDays[0]) : "");
  };
  return (
    <div className={styles.selectLabel}>
      <label htmlFor={inputId}>{name}</label>
      <input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={MIN_DAYS}
        max={MAX_DAYS}
        step={1}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={t.days}
        aria-describedby={error ? `${errorId} ${hintId}` : hintId}
        aria-invalid={error || undefined}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
      />
      {error && (
        <span id={errorId} role="alert" className={styles.error}>
          {t.notUsed(MIN_DAYS, MAX_DAYS, current.days === null ? t.noValue : String(current.days))}
        </span>
      )}
      <span id={hintId} className={styles.hint}>
        {crop.growingDays
          ? t.faoGuide(range(crop.growingDays, t.days), current.source === "farmer")
          : current.source === "farmer"
            ? t.usingYours
            : t.noPeriod}
        {t.wholeDays(MIN_DAYS, MAX_DAYS)}
      </span>
    </div>
  );
}

const daysText = (lang: Lang, f: CropFit) => (f.days === null ? "" : T[lang].needs(f.days, f.daysSource === "farmer"));

function OptionCard({ option: o, period, cellText }: { option: RotationOption; period: string; cellText: string }) {
  const lang = useLang();
  const t = T[lang];
  const cn = (c: { id: string; name: string }) => cropName(lang, c);
  const ev = o.evaluation;
  const withPeriod = ev.fits.filter((f) => f.fitsYears !== null);
  const worst = withPeriod.length ? withPeriod.reduce((a, b) => (b.fitsYears! < a.fitsYears! ? b : a)) : null;
  const total = ev.fits[0]?.totalYears ?? 0;
  const unknownFit = [...new Set(ev.fits.filter((f) => f.fitsYears === null && f.crop.group !== "fallow").map((f) => cn(f.crop)))];
  const legume = ev.legumes.find((c) => c.nFixKgHa);
  const hasFallow = ev.crops.some((c) => c.group === "fallow");
  const to = o.change ? cn(o.change.to.crop) : "";
  const from = o.change ? cn(o.change.from.crop) : "";

  const benefits: React.ReactNode[] = [];
  if (ev.legumes.length) {
    benefits.push(
      <>{t.benefitLegume(ev.legumes.map(cn).join(", "))} <Src tag="C3" />.</>,
    );
  }
  if (o.kind !== "current" && o.water === "less") {
    benefits.push(<>{t.benefitWater(o.change ? cn(o.change.to.crop) : "", o.change ? cn(o.change.from.crop) : "")} <Src tag="C1" />.</>);
  }
  if (ev.mixesRoots) benefits.push(<>{t.benefitRoots} <Src tag="C2" />.</>);

  return (
    <article className={styles.card} aria-label={t.title[o.kind]}>
      <ol className={styles.sequence} aria-label={t.byYear}>
        {ev.crops.map((c, i) => {
          const changed = o.change?.index === i;
          return (
            <li key={i} className={changed ? styles.changed : undefined}>
              <span className={styles.yearNo}>{t.year(i + 1)}</span> {cn(c)}
              {changed && <span className={styles.changedTag}>{t.changed}</span>}
            </li>
          );
        })}
      </ol>

      <div className={styles.why}>
        <p>
          <strong>{t.why}</strong>
          {o.kind === "current" && t.whyCurrent}
          {o.kind !== "current" && o.change && t.swap(to, from, o.change.index + 1)}
          {o.kind === "legume" && o.change && t.reasonLegume(to)}
          {o.kind === "water" && o.change && t.reasonWater(to, from, o.water === "less")}
          {o.kind === "season" && o.change && t.reasonSeason(to, from)}
          {o.kind === "family" && o.change && t.reasonFamily(to)}
        </p>
        {o.kind !== "current" && o.change && (
          <details className={`${styles.details} ${styles.more}`}>
            <summary>{t.more}</summary>
            <p>
              {o.kind === "legume" && t.ruleLegume}
              {o.kind === "water" && `${t.ruleWater}${o.legumesExcluded ? t.legumesLeftOut : ""}.`}
              {o.kind === "family" && `${t.ruleFamily}${o.legumesExcluded ? t.legumesLeftOut : ""}.${t.ruleFamilyEnd}`}
              {o.kind === "season" && `${t.ruleSeason}${o.legumesExcluded ? t.legumesLeftOut : ""}.`}
            </p>
          </details>
        )}
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>{t.factEvery}</dt>
          <dd>
            {!worst
              ? t.factUnknown
              : unknownFit.length
                ? t.factAtMost(worst.fitsYears!, total, period, unknownFit.join(", "))
                : t.factFits(worst.fitsYears!, total, period)}
            {worst && !unknownFit.length && (
              <span className={styles.ddNote}>{t.hardest(cn(worst.crop))}{daysText(lang, worst)}.</span>
            )}
          </dd>
        </div>
        {o.change && (
          <div>
            <dt>{t.longEnoughFor(cn(o.change.to.crop))}</dt>
            <dd>
              {o.change.to.fitsYears === null ? t.unknown : `${t.nOfYears(o.change.to.fitsYears, total)}${daysText(lang, o.change.to)}`}
              {o.change.from.fitsYears !== null && (
                <span className={styles.ddNote}>
                  {cn(o.change.from.crop)}: {t.nOfYears(o.change.from.fitsYears, total)}{daysText(lang, o.change.from)}
                </span>
              )}
            </dd>
          </div>
        )}
        {o.kind !== "current" && (
          <div>
            <dt>{t.waterNeed(o.change ? t.vs(cn(o.change.to.crop), cn(o.change.from.crop)) : null)}</dt>
            <dd>
              {o.water === "unknown" ? (
                t.waterUnknown
              ) : (
                <>
                  {capitalize(WATER_WORD[lang][o.water])} <span className={styles.ddAside}>{t.irrigatedShort}</span>
                </>
              )}
              {o.change?.to.crop.waterMm && o.change.from.crop.waterMm && (
                <details className={`${styles.details} ${styles.more}`}>
                  <summary>{t.more}</summary>
                  <p>
                    {t.vs(range(o.change.to.crop.waterMm, t.mm), range(o.change.from.crop.waterMm, t.mm))} {t.perSeason} <Src tag="C1" />.{" "}
                    {t.waterHow(WATER_SAME_MM)}
                  </p>
                </details>
              )}
            </dd>
          </div>
        )}
        <div>
          <dt>{t.addsNTitle}</dt>
          <dd>{ev.legumes.length ? t.yes(ev.legumes.map(cn).join(", ")) : t.no}</dd>
        </div>
      </dl>

      <p className={styles.caveat}>
        {t.caveat}
      </p>

      <details className={styles.details}>
        <summary>{t.evidence}</summary>
        <ul>
          {ev.fits.filter((f, i) => f.crop.group !== "fallow" && ev.fits.findIndex((g) => g.crop.id === f.crop.id) === i).map((f) => (
            <li key={f.crop.id}>
              {cn(f.crop)}:{" "}
              {f.crop.growingDays ? <>{t.faoPeriod(range(f.crop.growingDays, t.days))} <Src tag="C1" />. </> : <>{t.noFaoPeriod} <Src tag="C1" />. </>}
              {f.days !== null && f.fitsYears !== null && <>{t.usingDays(f.days, f.daysSource === "farmer", f.fitsYears, f.totalYears)} </>}
              {f.crop.waterMm && <>{t.waterIrrigated(range(f.crop.waterMm, t.mm))} <Src tag="C1" />.</>}{" "}
              {f.crop.rootM && <>{t.rooting(range(f.crop.rootM, t.m))} <Src tag="C2" />.</>}
            </li>
          ))}
          {legume && legume.nFixKgHa && (
            <li>
              {t.sask(cn(legume), legume.nFromAirPct ?? 0, range(legume.nFixKgHa, t.kgNha))} <Src tag="C3" />.
            </li>
          )}
        </ul>
      </details>

      <details className={styles.details}>
        <summary>{t.benefits}</summary>
        {benefits.length ? (
          <ul>{benefits.map((b, i) => <li key={i}>{b}</li>)}</ul>
        ) : (
          <p>{t.noBenefit}</p>
        )}
      </details>

      <details className={styles.details}>
        <summary>{t.notKnow}</summary>
        <ul>
          <li>{t.nk1} <Src tag="C1" />.</li>
          <li>{t.nk2}</li>
          <li>{t.nk3}</li>
          {ev.waterMissing.length > 0 && <li>{t.nkWater([...new Set(ev.waterMissing.map(cn))].join(", "))}</li>}
          {unknownFit.length > 0 && <li>{t.nkDays(unknownFit.join(", "))}</li>}
          <li>{t.nk4}</li>
          {hasFallow && <li>{t.nkFallow}</li>}
          <li>{t.nkArea(cellText)}</li>
        </ul>
      </details>

      <details className={styles.details}>
        <summary>{t.ask}</summary>
        <ul>
          <li>{t.ask1}</li>
          <li>{t.ask2}</li>
          <li>{t.ask3}</li>
          <li>{t.ask4(o.change ? cn(o.change.to.crop) : null)}</li>
          <li>{t.ask5}</li>
        </ul>
      </details>
    </article>
  );
}

