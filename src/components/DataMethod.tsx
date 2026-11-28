import { GRID_LAT_DEG, GRID_LON_DEG, GRID_SOURCE_URL } from "@/lib/power/grid";
import type { PowerSeries } from "@/lib/power/types";
import { useLang } from "@/lib/i18n/lang";
import styles from "./DataMethod.module.css";

/** One panel that lists every dataset, its resolution and coverage, each processing step, and the limits. */
export function DataMethod({ series }: { series: PowerSeries | null }) {
  return useLang() === "ru" ? <DataMethodRu series={series} /> : <DataMethodEn series={series} />;
}

function DataMethodEn({ series }: { series: PowerSeries | null }) {
  return (
    <section aria-labelledby="data-method" className={styles.section}>
      <h2 id="data-method" className={styles.heading}>Data &amp; method</h2>
      <p className={styles.subtitle}>Technical details, for your agronomist and for checking the numbers.</p>
      <details className={styles.panel}>
        <summary>Show details: data, how we count, limits</summary>

        <h3>Datasets</h3>
        <dl className={styles.list}>
          <dt>NASA POWER Daily API (meteorology)</dt>
          <dd>
            Parameters T2M_MIN (daily minimum air temperature at 2&nbsp;m, °C), T2M_MAX (daily maximum, °C), T2M (daily
            mean, °C) and PRECTOTCORR (corrected precipitation, mm/day). Grid {GRID_LAT_DEG}° latitude ×{" "}
            {GRID_LON_DEG}° longitude (
            <a href={GRID_SOURCE_URL} target="_blank" rel="noreferrer">
              POWER methodology
            </a>
            ), about 56 × 40–44&nbsp;km at these latitudes. Daily, from 1 January 1981 to the latest day NASA POWER has published (usually 2–3 days ago). A
            saved copy up to 31 October 2026 opens at once and works offline; the days after it are fetched live each
            visit. Seasons from 1981 to 2026 come from MERRA-2; the newest weeks come from GEOS-IT, which POWER may revise
            later (checked through the API response headers at the Astana point).
            {series && (
              <>
                {" "}
                This place: API {series.source.apiVersion}, sources {series.source.sources.join(", ")}, time standard{" "}
                {series.source.timeStandard}, downloaded {series.source.downloaded}.{" "}
                <a href={series.source.requestUrl} target="_blank" rel="noreferrer">
                  Request URL
                </a>
                . Data through {series.end}.
                {series.liveUpdate && (
                  <>
                    {" "}
                    Saved copy through {series.liveUpdate.snapshotEnd}; {series.liveUpdate.start} to {series.liveUpdate.end} fetched live on{" "}
                    {series.liveUpdate.downloaded} (sources {series.liveUpdate.sources.join(", ")},{" "}
                    <a href={series.liveUpdate.requestUrl} target="_blank" rel="noreferrer">
                      request URL
                    </a>
                    ).
                  </>
                )}
              </>
            )}
          </dd>
          <dt>NASA POWER Daily API (soil)</dt>
          <dd>
            Parameter GWETROOT, root-zone soil wetness: 0 means completely dry soil, 1 means saturated, unitless. Same grid,
            points and days as above; a model estimate (MERRA-2), not a field measurement. Downloaded 15 November 2026 for
            the 4 demo places; a drawn field gets it in the same live request.
            {series?.soilSource && (
              <>
                {" "}
                <a href={series.soilSource.requestUrl} target="_blank" rel="noreferrer">
                  Request URL
                </a>
                .
              </>
            )}
          </dd>
          <dt>Crop properties</dt>
          <dd>
            FAO Irrigation Water Management Training Manual 3 (growing period, seasonal water need), FAO-56 Table 22
            (rooting depth), and the Government of Saskatchewan (legume nitrogen fixation). These are global or Canadian
            reference values, not values from Kazakhstan. Links are under “Crop data sources” on this tab.
          </dd>
          <dt>NASA GIBS imagery (Satellite and NDVI views)</dt>
          <dd>
            MODIS Terra Corrected Reflectance (True Color), available from 24 Feb 2000, and MODIS Terra NDVI 8-day
            composite, available from 12 Feb 2025 (GIBS WMTS capabilities, read 15 Nov 2026). Served at zoom level 9,
            about 180&nbsp;m per pixel at these latitudes. For the current season the newest image is shown (yesterday&apos;s
            for true colour and NDVI, 2 days back for HLS); for a past season, 15 July of that year when the layer has it,
            otherwise 15 July of the latest year. The date shown under the map is the one used. Needs the internet.
            These are context layers: no result in the tool is computed from them. Clouds can hide the ground, and true colour
            images combine several satellite passes, which can leave visible seams. NDVI runs from 0.1 (bare, dry or sparse) to
            1.0 (dense green plants); values below 0, such as open water, are left clear, and low values can also come from
            cloud or snow, not only from bare soil.
          </dd>
          <dt>NASA HLS imagery (Satellite view, zoomed in)</dt>
          <dd>
            Harmonized Landsat Sentinel-2, HLS S30 (Sentinel-2) and HLS L30 (Landsat 8/9), 30&nbsp;m, served by GIBS up to
            zoom level 12 (capabilities read 24 Nov 2026). From zoom level 10 the tool lays the days from 8 days before to 8
            days after the image date over MODIS, the nearest day on top. One day covers only part of the area and may be
            cloudy. Display only: no result is computed from it.
          </dd>
          <dt>Land condition by region (Kazakhstan official reporting)</dt>
          <dd>
            Eroded agricultural and arable land for Akmola, Kostanay and North Kazakhstan regions, as of 1 November 2022,
            from the Ministry of Ecology&apos;s National Report on the State of the Environment for 2022 (Table 5.4), and arable
            area from the same report&apos;s regional sections. The eroded share of arable land is our calculation from those two
            figures (not available for Kostanay, where the report gives no arable area). National context: 21.31% of land
            degraded in 2019 (SDG 15.3.1, UNCCD). These are region-wide totals and say nothing about one field. Humus,
            bonitet and salinity by region were not found in public reports. Links and exact table rows: Sources tab and
            data/land in the repository.
          </dd>
          <dt>Map borders</dt>
          <dd>Natural Earth country and province borders (public domain), clipped to this area.</dd>
          <dt>Weather station for the check</dt>
          <dd>NOAA GHCN-Daily, station KZ000028952 Kustanai (WMO 28952), daily precipitation and minimum temperature, 1902–2025 with gaps after 2005; see data/stations in the repository.</dd>
        </dl>

        <h3>Processing steps</h3>
        <ol className={styles.steps}>
          <li>Download the daily POWER series for 4 demo points once and save them, so the demo works offline.</li>
          <li>Check units (°C, mm/day), that every day is present and in order, and the fill value (−999, none found).</li>
          <li>
            Growing season 1 April – 30 September (our choice for northern Kazakhstan). For each season: the longest run of
            days with precipitation under 1&nbsp;mm (CDD) and the number of days with a minimum below 0&nbsp;°C (FD), both
            ETCCDI definitions counted inside the season only.
          </li>
          <li>
            Soil moisture: the average of daily GWETROOT over the same season window, rounded to 2 decimals. Here a lower
            value (drier soil) ranks as worse. Checks: unitless, every value within 0–1, same days and point as the weather
            data.
          </li>
          <li>
            Rank the chosen season against the other seasons since 1981 at the same point. Among the worst 10% is
            &quot;Unusual&quot;, among the worst 25% is &quot;Watch&quot;. These cut-offs are our choice. In plain words:
            &quot;Unusual&quot; is a season among the worst 10% here since 1981 (about 1 season in 10); &quot;Watch&quot; is
            among the worst 25% (about 1 in 4) but not the worst 10%.
          </li>
          <li>
            Days between frosts for each calendar year: from the last day below 0&nbsp;°C before 15 July to the first on or
            after it. The season window and the 15 July split were chosen for northern Kazakhstan; a field elsewhere
            should check them first. Count the years with at least as many days as each crop needs from sowing to harvest (your value, or
            FAO&apos;s shortest).
          </li>
          <li>
            &quot;When to sow&quot; check: for a chosen sowing date (1 April – 30 June) and N days to harvest, count the years
            in which none of the N days starting on the sowing day had a minimum below 0&nbsp;°C, using the same last
            spring and first autumn frost per year. Sown the day after the last spring frost, a crop fits exactly when the
            days between frosts are at least N, the same rule as the rotation check; tests check this on all 4 demo places.
            Dates are days of the year, so in leap years they fall one calendar day earlier. The starting date is the day
            after the 9-in-10 last spring frost (moved to 1 April or 30 June if it falls outside the slider); the starting
            length is FAO&apos;s shortest period for the first crop of your rotation (spring wheat if none is chosen).
          </li>
          <li>Typical year: share of years with frost in each month and the median monthly precipitation, 1981–2025.</li>
          <li>
            Independent check: POWER at the Kostanay point against NOAA GHCN-Daily station Kustanai (about 1&nbsp;km away),
            25 growing seasons 1981–2005 for precipitation and 26 (1981–2006) for minimum temperature. Correlation per
            season: precipitation total 0.80, longest dry spell 0.87 (0.44 without the extreme 1991 season), frost days 0.89.
            On average POWER gives 6&nbsp;mm less rain per season, a longest dry spell about 2 days shorter, and 4 more
            frost days than the station; both frost dates fall about 2 days later
            in POWER, so the days between frosts differ by under a day on average. The station&apos;s longest dry spell is
            also 1991. Other points and later years are not checked this way.
          </li>
          <li>
            Your field: the area of the drawn outline is computed on a sphere (the same method as Leaflet.draw and Turf),
            and its centre is the average of the corners. The weather for that centre comes from a live NASA POWER request
            for the same period and parameters as the demo places, checked in the same way (units, missing days, fill
            values).
          </li>
          <li>
            The main results for the 4 demo places (season indices, ranks, days between frosts, frost dates, the typical
            year) were also computed separately in Python from the raw files, and automated tests check that the app
            matches them.
          </li>
        </ol>

        <h3>Limits</h3>
        <ul className={styles.steps}>
          <li>
            One weather point (one grid cell) covers tens of kilometres. The tool describes the area around a point, not
            your field.
          </li>
          <li>
            The weather is a NASA computer estimate (model reanalysis, MERRA-2), not measured at weather stations. It can
            differ from what a nearby weather station recorded.
          </li>
          <li>The colours show that a season was unusual for this place. They do not show whether crops were damaged.</li>
          <li>
            Frost here means the air at 2&nbsp;m above the ground fell below 0&nbsp;°C, averaged over the area. Many crops
            survive a light frost.
          </li>
          <li>
            Soil moisture is a computer estimate averaged over the area, not checked against a ground station. The tool
            knows nothing about soil type or fertility, pests, prices, markets or equipment. It does not predict yield or
            income.
          </li>
          <li>
            The 4 demo places work without the internet. Your own field and the Satellite and NDVI views need the internet.
            The season dates were chosen for northern Kazakhstan.
          </li>
        </ul>

        <h3>Use of AI</h3>
        <p>
          The team came up with the idea. An AI assistant (Claude) was used to write and test code, check data, and draft
          text. All data on screen comes from the sources above.
        </p>
        <p>
          The &quot;Summary&quot; box on the Crops tab is written by Google Gemini once a rotation is filled in. It
          receives only the facts shown on the rotation cards and may cite only NASA POWER and the FAO and Saskatchewan
          sources listed there. The app rejects an answer that adds any number not in those facts, a web link, or another
          source. The summary is labelled as AI-written; the cards stay the reference.
        </p>
      </details>
    </section>
  );
}

/** The same panel in Russian. Numbers, dates and claims are the same as in the English panel. */
function DataMethodRu({ series }: { series: PowerSeries | null }) {
  return (
    <section aria-labelledby="data-method" className={styles.section}>
      <h2 id="data-method" className={styles.heading}>Данные и метод</h2>
      <p className={styles.subtitle}>Технические подробности — для агронома и для проверки цифр.</p>
      <details className={styles.panel}>
        <summary>Показать подробности: данные, как считаем, ограничения</summary>

        <h3>Наборы данных</h3>
        <dl className={styles.list}>
          <dt>NASA POWER Daily API (метеорология)</dt>
          <dd>
            Параметры T2M_MIN (суточный минимум температуры воздуха на высоте 2&nbsp;м, °C), T2M_MAX (суточный максимум,
            °C), T2M (среднесуточная, °C) и PRECTOTCORR (скорректированные осадки, мм/сутки). Сетка {GRID_LAT_DEG}° по
            широте × {GRID_LON_DEG}° по долготе (
            <a href={GRID_SOURCE_URL} target="_blank" rel="noreferrer">
              методика POWER
            </a>
            ), около 56 × 40–44&nbsp;км на этих широтах. Ежедневно, с 1 января 1981 года до последнего дня, который
            опубликовала NASA POWER (обычно 2–3 дня назад). Сохранённая копия по 31 октября 2026 года открывается сразу и
            работает без интернета; дни после неё подгружаются при каждом посещении. Сезоны с 1981 по 2026 год взяты из
            MERRA-2; последние недели — из GEOS-IT, и POWER может их позже уточнить (проверено по заголовкам ответа API в
            точке Астаны).
            {series && (
              <>
                {" "}
                Это место: API {series.source.apiVersion}, источники {series.source.sources.join(", ")}, стандарт времени{" "}
                {series.source.timeStandard}, загружено {series.source.downloaded}.{" "}
                <a href={series.source.requestUrl} target="_blank" rel="noreferrer">
                  URL запроса
                </a>
                . Данные по {series.end}.
                {series.liveUpdate && (
                  <>
                    {" "}
                    Сохранённая копия по {series.liveUpdate.snapshotEnd}; с {series.liveUpdate.start} по {series.liveUpdate.end} подгружено{" "}
                    {series.liveUpdate.downloaded} (источники {series.liveUpdate.sources.join(", ")},{" "}
                    <a href={series.liveUpdate.requestUrl} target="_blank" rel="noreferrer">
                      URL запроса
                    </a>
                    ).
                  </>
                )}
              </>
            )}
          </dd>
          <dt>NASA POWER Daily API (почва)</dt>
          <dd>
            Параметр GWETROOT, влажность почвы в корневом слое: 0 — совсем сухая почва, 1 — насыщена водой, без единиц. Та
            же сетка, точки и дни, что выше; это модельная оценка (MERRA-2), а не измерение в поле. Загружено 15 ноября 2026
            года для 4 демо-мест; нарисованное поле получает её тем же живым запросом.
            {series?.soilSource && (
              <>
                {" "}
                <a href={series.soilSource.requestUrl} target="_blank" rel="noreferrer">
                  URL запроса
                </a>
                .
              </>
            )}
          </dd>
          <dt>Свойства культур</dt>
          <dd>
            Учебное пособие FAO по управлению поливной водой № 3 (период вегетации, сезонная потребность в воде), FAO-56,
            таблица 22 (глубина корней) и Правительство Саскачевана (связывание азота бобовыми). Это мировые или канадские
            справочные значения, а не значения из Казахстана. Ссылки — в блоке «Источники данных о культурах» на этой вкладке.
          </dd>
          <dt>Снимки NASA GIBS (виды «Спутник» и NDVI)</dt>
          <dd>
            MODIS Terra Corrected Reflectance (True Color), доступен с 24 февраля 2000 года, и MODIS Terra NDVI, 8-дневный
            композит, доступен с 12 февраля 2025 года (возможности GIBS WMTS, прочитано 15 ноября 2026 года). Отдаются на
            уровне масштаба 9, около 180&nbsp;м на пиксель на этих широтах. Для текущего сезона показывается самый свежий
            снимок (вчерашний для естественных цветов и NDVI, двухдневной давности для HLS); для прошлого сезона — 15 июля
            того года, если слой его содержит, иначе 15 июля последнего года. Под картой показана использованная дата. Нужен интернет. Это
            слои для контекста: ни один результат инструмента по ним не считается. Облака могут закрывать землю, а снимки в
            естественных цветах собраны из нескольких пролётов спутника, поэтому могут быть видны швы. NDVI идёт от 0,1
            (голая, сухая или редкая растительность) до 1,0 (густые зелёные растения); значения ниже 0, например открытая
            вода, оставлены прозрачными, а низкие значения могут давать и облака или снег, а не только голая почва.
          </dd>
          <dt>Снимки NASA HLS (вид «Спутник» при приближении)</dt>
          <dd>
            Harmonized Landsat Sentinel-2: HLS S30 (Sentinel-2) и HLS L30 (Landsat 8/9), 30&nbsp;м, GIBS отдаёт их до уровня
            масштаба 12 (возможности прочитаны 24 ноября 2026 года). С уровня 10 инструмент кладёт поверх MODIS снимки за дни
            от 8 дней до 8 дней после даты снимка, ближайший день сверху. Один день покрывает только часть территории и может быть
            облачным. Только для показа: ни один результат по ним не считается.
          </dd>
          <dt>Состояние земель по областям (официальная отчётность Казахстана)</dt>
          <dd>
            Эродированные с/х угодья и пашня Акмолинской, Костанайской и Северо-Казахстанской областей на 1 ноября 2022 года
            из Национального доклада Минэкологии о состоянии окружающей среды за 2022 год (табл. 5.4) и площадь пашни из
            разделов об областях того же доклада. Доля эродированной пашни — наш расчёт по этим двум цифрам (для Костанайской
            области недоступна: площади пашни в докладе нет). Для сравнения по стране: 21,31% земель деградировано в 2019
            году (ЦУР 15.3.1, UNCCD). Это итоги по области, они ничего не говорят об отдельном поле. Гумус, бонитет и
            засолённость по областям в открытых отчётах не найдены. Ссылки и точные строки таблиц — во вкладке «Источники» и
            в data/land репозитория.
          </dd>
          <dt>Границы на карте</dt>
          <dd>Границы стран и областей Natural Earth (общественное достояние), обрезанные по этому району.</dd>
          <dt>Метеостанция для проверки</dt>
          <dd>NOAA GHCN-Daily, станция KZ000028952 Kustanai (WMO 28952), суточные осадки и минимальная температура, 1902–2025 с пропусками после 2005 года; см. data/stations в репозитории.</dd>
        </dl>

        <h3>Шаги обработки</h3>
        <ol className={styles.steps}>
          <li>Один раз загрузить суточные ряды POWER для 4 демо-точек и сохранить их, чтобы демо работало без интернета.</li>
          <li>Проверить единицы (°C, мм/сутки), что каждый день на месте и идёт по порядку, и значение-заполнитель (−999, не найдено).</li>
          <li>
            Вегетационный сезон 1 апреля – 30 сентября (наш выбор для севера Казахстана). Для каждого сезона: самая длинная
            серия дней с осадками меньше 1&nbsp;мм (CDD) и число дней с минимумом ниже 0&nbsp;°C (FD), оба по определениям
            ETCCDI, только внутри сезона.
          </li>
          <li>
            Влажность почвы: среднее суточного GWETROOT за то же окно сезона, округлённое до 2 знаков. Здесь меньшее значение
            (более сухая почва) считается худшим. Проверки: без единиц, все значения в пределах 0–1, те же дни и точка, что у
            погодных данных.
          </li>
          <li>
            Сравнить выбранный сезон с другими сезонами с 1981 года в той же точке. Среди худших 10% — «Необычно», среди
            худших 25% — «Внимание». Эти пороги — наш выбор. Проще говоря: «Необычно» — сезон среди 10% самых плохих
            здесь с 1981 года (примерно 1 сезон из 10); «Внимание» — среди 25% самых плохих (примерно 1 из 4), но не среди
            10%.
          </li>
          <li>
            Дни между заморозками для каждого календарного года: от последнего дня ниже 0&nbsp;°C до 15 июля до первого 15
            июля или позже. Окно сезона и граница 15 июля выбраны для севера Казахстана; для поля в другом месте их нужно
            сначала проверить. Посчитать годы, в которых дней было не меньше, чем нужно каждой культуре от посева до уборки
            (ваше значение или наименьшее значение FAO).
          </li>
          <li>
            Проверка «Когда сеять»: для выбранной даты посева (1 апреля – 30 июня) и N дней до уборки посчитать годы, в
            которых ни в один из N дней, начиная с дня посева, минимум не опускался ниже 0&nbsp;°C. Используются те же
            последний весенний и первый осенний заморозок каждого года. При посеве на следующий день после последнего
            весеннего заморозка культура успевает ровно тогда, когда дней между заморозками не меньше N, — то же правило,
            что в сравнении севооборотов; тесты проверяют это на всех 4 демо-местах. Даты — дни года, поэтому в високосные
            годы они приходятся на календарный день раньше. Исходная дата — день после последнего весеннего заморозка
            «9 лет из 10» (1 апреля или 30 июня, если он выходит за пределы ползунка); исходная длина — наименьшее значение
            FAO для первой культуры вашего севооборота (яровая пшеница, если культура не выбрана).
          </li>
          <li>Типичный год: доля лет с заморозками в каждом месяце и медиана месячных осадков, 1981–2025.</li>
          <li>
            Независимая проверка: POWER в точке Костаная против станции NOAA GHCN-Daily Kustanai (около 1&nbsp;км), 25
            вегетационных сезонов 1981–2005 по осадкам и 26 (1981–2006) по минимальной температуре. Корреляция по сезонам:
            сумма осадков 0,80, самый длинный засушливый период 0,87 (0,44 без экстремального сезона 1991 года), дни с
            заморозками 0,89. В среднем POWER даёт на 6&nbsp;мм меньше осадков за сезон, самый длинный засушливый период
            примерно на 2 дня короче и на 4 дня с заморозками больше, чем станция; обе даты заморозков в POWER примерно на 2
            дня позже, поэтому дни между заморозками в среднем различаются меньше чем на день. Самый длинный засушливый период
            на станции тоже в 1991 году. Другие точки и более поздние годы так не проверялись.
          </li>
          <li>
            Ваше поле: площадь нарисованного контура считается на сфере (тот же метод, что в Leaflet.draw и Turf), а его центр
            — среднее углов. Погода для этого центра берётся живым запросом к NASA POWER за тот же период и с теми же
            параметрами, что и для демо-мест, и проверяется так же (единицы, пропущенные дни, значения-заполнители).
          </li>
          <li>
            Основные результаты для 4 демо-мест (индексы сезонов, места в рейтинге, дни между заморозками, даты заморозков,
            типичный год) также посчитаны отдельно на Python по исходным файлам, и автоматические тесты проверяют, что
            приложение с ними совпадает.
          </li>
        </ol>

        <h3>Ограничения</h3>
        <ul className={styles.steps}>
          <li>
            Одна точка погоды (одна ячейка сетки) охватывает десятки километров. Инструмент описывает округу вокруг точки, а
            не ваше поле.
          </li>
          <li>
            Погода здесь — расчёт NASA по модели (реанализ MERRA-2), а не измерения метеостанций. Она может отличаться от
            того, что записала ближайшая метеостанция.
          </li>
          <li>Цвета показывают, что сезон был необычным для этого места. Они не показывают, пострадали ли посевы.</li>
          <li>
            Заморозок здесь — воздух на высоте 2&nbsp;м над землёй холоднее 0&nbsp;°C, в среднем по округе. Многие культуры
            переносят лёгкий заморозок.
          </li>
          <li>
            Влажность почвы — расчёт по модели, среднее по округе, не сверенное с наземной станцией. Инструмент ничего не
            знает о типе и плодородии почвы, вредителях, ценах, рынках и технике. Урожай и доход он не предсказывает.
          </li>
          <li>
            4 демо-места работают без интернета. Вашему полю и видам «Спутник» и NDVI нужен интернет. Сроки сезона выбраны
            для севера Казахстана.
          </li>
        </ul>

        <h3>Использование ИИ</h3>
        <p>
          Идею придумала команда. ИИ-ассистент (Claude) помогал писать и тестировать код, проверять данные и составлять
          тексты, включая этот перевод. Все данные на экране взяты из источников выше.
        </p>
        <p>
          Блок «Кратко» на вкладке «Культуры» пишет Google Gemini. Он получает только факты с карточек севооборотов и может
          ссылаться только на NASA POWER и источники FAO и Саскачевана, указанные там. Приложение отклоняет ответ, если в нём
          есть число, которого нет в этих фактах, веб-ссылка или другой источник. Сводка помечена как написанная ИИ; главным
          источником остаются карточки.
        </p>
      </details>
    </section>
  );
}
