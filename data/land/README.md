# Land condition: official figures used in the app

Read on 2026-11-26 and checked a second time against each source by a separate reviewer. Used in `src/lib/land/kz.ts`.

## L1. National Report on the State of the Environment, 2022 (Ministry of Ecology and Natural Resources)

https://ecogosfond.kz/wp-content/uploads/2023/12/NDSOS-2022-RUS-gotov1-1.pdf

Table 5.4, "Площади эродированных сельскохозяйственных угодий на 01.11.2022 года, тыс. га". Columns: eroded agricultural
land total, water-eroded (смытые), wind-eroded (дефлированные), both; eroded arable land total, water, wind, both; arable
land by degree: slight, medium and strong.

| Region | Row as printed |
|---|---|
| Akmola | `Акмолинская 571,6 562 9,6 - 352,2 351,3 0,9 - 317,9 34,3` |
| Kostanay | `Костанайская 769,9 158,7 611,2 - 93,5 63,4 30,1 - 77,5 16` |
| North Kazakhstan | `Северо-Казахстанская 56 56 - - 28 28 - - 23,7 4,3` |
| Kazakhstan total | `ИТОГО 29320,1 4950,3 24168,1 201,7 1758,4 1220 451,8 96,2 1365,2 252,6` |

Arable land areas, regional land sections of the same report:
- Akmola (12.2.3): "10 881,8 тыс. га занимают сельскохозяйственные угодья, из которых пашни – 6 087,5 тыс. га".
- North Kazakhstan (12.14.3): "земли сельскохозяйственного назначения занимают территорию 7271,2 тыс.га ... Из них пашни занимают 4959,5 тыс.га".
- Kostanay: the report gives no arable area in this form, so the app shows no eroded share for Kostanay.

The 2023 report repeats Table 5.4 with the same numbers (dated 01.11.2023), so there is no newer change to show.
The 2024 report exists only as scanned images and was not used.

## L2. UNCCD data dashboard, Kazakhstan

https://data.unccd.int/country-overview?country=KAZ — "21.31% of the total land area is degraded in 2019"
(56.69 million ha), from Kazakhstan's 2022 national report.

## L3. SDG 15.3.1 data file, Bureau of National Statistics

https://stat.gov.kz/upload/medialibrary/fc2/qt81w3fjihoxykif4vuylo8c5w9wz95q/15.3.1%20%D1%80%D1%83%D1%81.xlsx

Rows (тыс. га): Akmola 571.6 (2010–2022), 577.2 (2023–2024), 93.9 (2025*); Kostanay 769.9 (2010–2022), 3050.6 (2023–2024),
709.8 (2025*); North Kazakhstan 56 (2010–2022), 56.2 (2023–2024), 0 (2025*). The values repeat over many years, Kostanay
jumps without explanation in 2023, and 2025* comes from a new partial survey (53.5 mln ha of 182.0 mln ha; national
result 2.7 mln ha actually degraded, about 5% of the surveyed area). Because of this the app lists this file as a source
only and does not use its numbers in the results.

## Not found

Humus content, soil bonitet, salinity and degraded pasture by region for Akmola, Kostanay and North Kazakhstan were not
found in these reports or in the international sources checked (UNCCD, VNR 2025, UNDP-GEF).
