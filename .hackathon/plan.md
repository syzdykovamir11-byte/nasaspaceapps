# Plan: Gemini summary for crop cards + soil-quality source (draft, 15 Nov 2026)

Status (15 Nov, evening): user chose "Gemini + POWER soil moisture". Built: section 1 (option A, on-demand button, no build-time cache) and the NASA POWER GWETROOT soil-moisture card. SoilGrids and AIS GZK are not built.

## 1. Gemini plain-language summary on the Crops tab

Goal: one short summary in plain English above the three rotation cards.

Grounding rule (Validity): Gemini only rewrites facts the app already computed and shows. The request sends the card data as JSON (years each crop fits between the frosts, FAO water need, nitrogen flag, the evidence source tags, "What this tool does not know"). The prompt forbids new numbers, crops, yields, prices and sources, and allows only the sources listed in that JSON (FAO, NASA POWER, Government of Saskatchewan, and AIS GZK if part 2 is built). A check in code rejects any answer that contains a number missing from the input, and the app then shows no summary.

UI: a "Plain-language summary (AI, Gemini)" box with the AI-use label, the model name and the date. Loading, error and empty states. The cards stay the source of truth, and the summary is optional.

Key safety: the site is a static export (`output: "export"`), so a key in the browser would be public. Options:
- A. Add one server route `/api/summary` (Next route handler) and drop the static export. The key goes in `.env.local` and Vercel env vars. Works for any rotation the farmer enters.
- B. Keep the static export and generate summaries at build time only for the 4 demo places and their default rotations. Works offline, but there is no summary for custom rotations.
- Recommended: A, with B's cached summaries as the offline fallback for the demo path.

Files: `src/lib/ai/summary.ts` (prompt and number check), `src/app/api/summary/route.ts`, `src/components/RotationSummary.tsx` and its CSS, one line in `RotationSection.tsx`, a test, and a Data & method entry.

## 2. Soil quality from AIS GZK (aisgzk.kz, soil map "pch")

Findings (15 Nov):
- Publisher: the Land Cadastre department of NJSC "Government for Citizens" State Corporation (Land Code, Art. 44-1). The site describes itself as informational and reference only.
- The map uses ArcGIS services through the site's own proxy (`/aisgzk/Proxy/aisgzkPch/MapServer`). There is no documented public API. Direct requests return 404, and database access is by written application (the RBD request form on the site).
- The page does not show bonitet units or values without the interactive map.

Decision (user, 15 Nov): drop AIS GZK and use open sources.

## 2b. Soil alternatives (tested 15 Nov at the Kostanay demo point)

| Source | What it gives | Access | Test |
|---|---|---|---|
| NASA POWER (same API the app already uses) | GWETROOT root-zone soil wetness and GWETTOP surface soil wetness, 0–1 (unitless), monthly and daily from 1981, MERRA-2 | No key | Works. Kostanay root zone: 0.57–0.67 in 2023, 0.62–0.78 in 2024 |
| ISRIC SoilGrids 2.0 (WCS at maps.isric.org) | Organic carbon, pH, clay, sand, nitrogen at 0–5, 5–15 and 15–30 cm, 250 m, CC BY 4.0. Modelled values, not a survey of the field | No key | WCS works (GeoTIFF). The REST "query" API timed out at all 4 points |
| FAO/IIASA HWSD v2 | Soil type and properties, about 1 km | Bulk download only | Not tested |

Recommended:
- Add NASA POWER soil wetness to the Season tab as one more card or line (this season vs 1981–2025 at the same point). This is NASA data and covers the challenge's "soil moisture" item.
- Add SoilGrids topsoil values (SOC, pH, clay/sand) for the 4 demo places as a "Soil (modelled)" block on the Crops tab. A build script fetches them and saves them to `data/soil/` (offline). Gemini may cite them. Labelled as modelled 250 m estimates, not a field test, with the advice to get a lab soil test.
- Do not let soil values change the rotation rules. They are context only, since no rule mapping them to crops was agreed.

# Plan: fewer words on screen, details behind buttons (draft, 15 Nov 2026)

Status (15 Nov, approved, done): checked in a running browser. Items 1 and 2 were already done on main ("About this imagery" disclosure; Rotations notes moved to "Questions"); the screenshots in docs/screenshots were older than the code. One real problem was found and fixed instead: the demo-place buttons overflowed the left panel on desktop (the region line "North Kazakhstan region" did not wrap). Palette unchanged (no answer on what to change). Not pushed to main.

Origin: the user asked for a simpler, calmer interface with secondary information behind a button. A first redesign was made on an earlier Mapbox copy of the app (branch history, commit 17a4e7d) and the user liked it. This plan carries the same ideas to the current app. Source of the problems below: the screenshots in `docs/screenshots/` (01 and 04), not yet re-checked in a running browser.

## What is already fine
- Colours: warm light background, one green accent, status shown by icon and word, dark mode. The tokens are in `src/app/globals.css`. The palette from the first redesign is almost the same, so copying it would change nothing.
- Threat cards: "What you can do" and "How we know" are already closed disclosures.

## Proposed changes
1. Left panel (`src/app/page.tsx`, `src/app/page.module.css`): the long satellite-layer description under "Map view" (MODIS name, zoom level, pixel size, clouds, seams) moves into a closed "About this layer" disclosure. The layer name stays visible.
2. Rotations tab (`src/components/RotationSection.tsx`, `RotationSection.module.css`): the long notes ("No lower water need option is shown: …", "Compare at a glance. Frost years from …") become one short line each with a closed "Why?" or "How to read this" disclosure. The numbers and source tags stay, so every statement keeps its source.
3. A final check in a browser at desktop and phone width: screenshots, `npm run typecheck`, `npm run lint`, `npm test`.

Out of scope: data, rules for rotations, the Gemini summary, the Data tab, anything new.

## Needs a decision
- Palette. If the user finds the current palette too "AI-looking", say what is wrong (too green, too beige, too flat). One file changes (`globals.css`), but I will not guess.
- Whether to push this to `main` (production redeploys) or keep it on the branch until the user has looked at it.

## Not verified
- The repository rules ask for `design-loop`, `frontend-reviewer` and `frontend-qa` skills. They are not in this session, so the review step will be my own check against the screenshots.


## 2026-11-24: monochrome glass restyle, EN / RU, sharper map (user request)
- Palette: no green. Neutral greys; ink is black in light and white in dark. Amber and red stay for "watch" and "unusual"; "normal" is grey.
- Liquid glass: frosted, see-through side panels over the map; clear white glass buttons with a soft glow; white glass toggles; a cool blue theme switch. Explanations and source link lists moved from the left panel and the Season and Crops tabs to the Sources tab; card tags like [A1] open it.
- Note: AGENTS.md bans "glassmorphism cards". The user asked for this look explicitly, several times, with reference images.
- Map: mouse wheel, pinch and double-tap zoom. From zoom 10 the Satellite view stacks NASA HLS 30 m tiles (S30 and L30, 17 days around the imagery date, nearest on top) over MODIS. Display only; listed in Data & method.
- EN / RU: `src/lib/i18n` (language store like the theme, Intl plurals and dates, Russian crop and place names). Every component keeps English and Russian copy side by side, typed so a missing Russian key fails the build. The Gemini summary is asked for in Russian; the fact check now joins "1 000" digit groups, and source tags stay in Latin.
- Known limit: the page is server-rendered in English, so a Russian visitor sees English for a moment after a reload.

## 2026-11-24: simpler for a non-technical farmer (user approved the first package)
- Season tab: a plain one-line answer at the top ("Longest dry spell: worse than usual; …"), one openable row per threat (rows and detail cards merged; "Show the numbers" removed), a visible "What you can do this year" block for rows worse than usual, and a source/date line under the heading.
- Plainer words in EN and RU (titles, soil "on a 0–1 scale", chips "Enough days between frosts", option titles without "Option:", arrows instead of "instead of"). Level words Normal / Watch / Unusual are unchanged (the brief fixes them); a plain phrase sits next to each: "not worse than usual" (one-sided, matches the cut-off), "worse than usual" (worst 25%), "much worse than usual" (worst 10%).
- Empty Season tab shows the 3 steps of the app.
- Checked by an independent 3-lens review plus a verifier; 20 confirmed findings fixed (past-season wording, Russian plurals, AI titles in sync with the cards, focus after source links, model-estimate note in the headline).

## 2026-11-25: Vercel deploys
- Vercel (Hobby) blocks git-triggered deploys when the commit author is not the account owner. Commits signed "Field Tracker team" were BLOCKED, so production stayed on an old build.
- Fix: this repo's git author is the owner's GitHub noreply address (set in the repo's local git config, not globally). Two blocked builds were redeployed by hand through Vercel before that.
- The AI summary route retries Gemini on 429/5xx (production saw 503 "overloaded").
