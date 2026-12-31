# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Project Overview

`@stanlemon/lectionary` is a JavaScript library for calculating the Western Christian liturgical calendar (church year) and displaying the appointed weekly readings and prayers in the Lutheran tradition. It ships as both an npm package (the core library) and a React web app deployed to Cloudflare Pages.

The codebase now supports two lectionary modes:

- **1-year lectionary** — the historic 57-week flow with Gesima Sundays and Trinity numbering.
- **3-year lectionary** — Series A/B/C with Epiphany 6-8 support, Proper Sundays in Ordinary Time, and shared festival/daily/commemoration datasets.

## Commands

This project uses **pnpm** for dependency management. Do not use `npm install`,
`npm ci`, or `npm run` for repository tasks.

```bash
pnpm start        # Vite dev server
pnpm build        # Production build
pnpm typecheck    # TypeScript type check, tests included
pnpm test         # Run Vitest tests
pnpm test:coverage # Run tests with required coverage
pnpm test:package  # Build and check production package exports
pnpm lint         # Biome check
pnpm lint:format  # Biome check with --write
```

**After every code change you MUST:**
1. Run `pnpm lint:format` to auto-format with Biome
2. Run `pnpm test` to verify all tests pass

Run a single test file:
```bash
pnpm test -- Year.test.js
```

Watch mode:
```bash
pnpm test -- --watch
```

Coverage report:
```bash
pnpm test:coverage
```

## JavaScript Conventions

- Prefer language-level privacy for internals. Use `#privateField` and
  `#privateMethod()` for class internals instead of underscore naming
  conventions like `_helper()`.
- Only use underscore-prefixed names when true privacy is not possible or when
  preserving an existing public API shape is intentional.

## Architecture

### Core Library (`/lib`)

The library is the primary artifact. Key pieces:

- **`Year.ts` / `Week.ts` / `CalendarBuilder.ts`** — One-year calendar calculations and month grid generation.
- **`YearFactory.ts`** — Memoized factory/cache for `Year`-like calculators. `Week` and `Series` use this to avoid recomputing anchor dates.
- **`lib/3year/Year.ts` / `lib/3year/Week.ts` / `lib/3year/Series.ts` / `ProperSundays.ts`** — Three-year logic: Advent-based Series A/B/C, the Transfiguration-before-Lent rule, and Proper 3-29 mapping for Ordinary Time.
- **`Loader.ts` / `SimpleLoader.ts` / `KeyLoader.ts` / `lib/3year/KeyLoader.ts` / `matchesProperDate.ts`** — Proper-loading pipeline. One-year loading keys off `Week`; three-year loading keys off `Series` plus `ThreeYearWeek`.
- **`Sundays.ts`** — Shared week constants for both modes. Three-year mode reuses the historic Gesima slots for Epiphany 6-8 and adds `PROPER_3`-`PROPER_29` as `58`-`84`.
- **`utils.ts`** — Lookup helpers plus precedence rules (`getPrecedence`, `getDisplayPropers`) for lectionary-versus-festival collisions.
- **`index.ts`** — Public exports for both one-year and three-year APIs. `pnpm build` emits the package entrypoint and declarations to `dist/lib`.

### React App (`/app`)

- **`App.tsx`** — Root router (wouter, real paths). Routes: `/`, `/:year/:month/`, `/:year/:month/:day/`, `/today`, and `/church-year/:year?/:month?/:day?`. `/` reopens the last view used (`lastView.ts`, kept in `localStorage`), or the calendar the first time.
- **`main.tsx` / `hashLinks.ts`** — Browser entry. Mounts `App` and opens old hash addresses (`/#/2026/12/20/`) at their paths.
- **`staticSite.tsx` / `prerender.ts` / `pageInfo.ts`** — Static pages for search engines and readers without JavaScript; see Build & Config. `pageInfo.ts` has every page's title and description.
- **`LectionaryContext.tsx`** — Owns the active lectionary type, persists it in `localStorage`, and provides the active loader through React context. Its loaders hand the library only the propers whose `day` can match, because the church year loads every day of a year.
- **`liturgicalDay.ts`** — The model that every view reads days through: titles, color, observances in order of precedence, and readings. Change how a day is described here, not in a view, so that the views keep agreeing.
- **`churchWeeks.ts`** — The weeks and seasons from one Advent 1 to the next (52 or 53 weeks).
- **`Calendar.tsx`** — Monthly view: weeks as bands of altar cloth with a wide Sunday column, built from `CalendarBuilder`. Every cell gives all of the day's readings and its commemoration. Compact layouts show a tappable grid and a panel for the selected day.
- **`ChurchYear.tsx` / `Wheel.tsx` / `wheelGeometry.ts`** — The church year as an SVG wheel of weeks, beside the selected week's readings and above its Sunday's full propers.
- **`spin.ts` / `SpinIcon.tsx`** — The button that spins to a random week of the church year, on the church year and on each day. `Wheel` and `HeroArcs` each have a `spin` handle for it.
- **`Day.tsx`** — Single-day page: week strip, readings, and all propers, with precedence-aware primary, secondary, and daily sections.
- **`HeroArcs.tsx`** — The pieces of the wheel beside or above a day's title, which turn when the day spins to another week.
- **`DayPropers.tsx`** — All of a day's readings and propers, shared by the single-day page and the church year.
- **`ProperText.tsx`** — Renders the small set of markup found in the datasets (`<i>`, `<b>`, `<br />`, `&nbsp;`) as React elements.
- **`RouteChange.tsx`** — What happens between views: focus moves to the new heading if the followed link is gone, days start at the top, and a static page's tags are dropped.
- **`SiteHeader.tsx`** — Skip link, site name, view tabs, lectionary switch, color mode button, and footer.
- **`colorMode.ts`** — The light or dark mode in use. It follows the device until the reader chooses the other mode, which `localStorage` keeps as `color-mode`. Going back to the device's mode clears the choice.

The typeface, Ysabeau Office, is self-hosted through `@fontsource-variable/ysabeau-office`. It is a dev dependency because only the app uses it. `App.css` sizes a local fallback font to match it, so that text does not move when the typeface arrives; a new typeface needs new numbers there.

### Data (`/data`)

JSON files for propers (appointed readings). Entries use either liturgical keys (`week` + lectionary `day`) or fixed-date keys (`month` + calendar `day`), plus `type` and `text`.

- `types.json` — Maps integer type IDs (0–39) to categories. Notable: `0` = title, `1` = Epistle, `2` = Gospel, `19` = Old Testament, `20` = Collect, `23` = Antiphon, `25` = liturgical color.
- `lsb-1yr.json` — Primary 1-year lectionary.
- `lsb-3yr-a.json`, `lsb-3yr-b.json`, `lsb-3yr-c.json` — Series-specific three-year lectionary datasets.
- `lsb-festivals.json`, `lsb-daily.json`, `lsb-commemorations.json` — Shared supplemental propers used by both lectionary modes.
- `tlh.json` — Alternative TLH lectionary.
- `tests.json` — Reference data used in test assertions.

### Build & Config

Build tooling uses Vite (`vite.config.ts`) and TypeScript (`tsconfig.json`, `tsconfig.build.json`). Tests run via Vitest with jsdom. Biome is configured in `biome.json`.

`pnpm build` also renders static pages into `dist/`: every month and day of the previous, current and next calendar years, `/church-year/`, a sitemap, and `/404.html`. They use the 1-year lectionary and give titles, colors, readings and the texts of the propers, but don't mark today (`StaticPageContext`). The app replaces them once it loads, without hydration. Other addresses get only the site header until then, through `public/_redirects` or, outside those years, `404.html`. So does `/`. Code that renders must work without `window` or `document`. The build puts the stylesheet inside each page (`vite.config.ts`), and `public/_headers` lets browsers keep the hashed files in `/assets/`.

Cloudflare Pages builds and publishes the web app to <https://lectionary.stanlemon.com> when `master` changes, and builds a preview for each other branch. Its settings are in `wrangler.toml`.

## Testing

Tests live alongside source files (`*.test.ts` / `*.test.tsx`).
`tests/PackageExportsTest.mjs` uses Node to import the built package through
its declared exports after a production build. It checks representative Date
and Advent-series contracts without launching a browser.

GitHub Actions runs required coverage and the production package check on
pull requests, `master`, and Renovate branches. Coverage includes production
`app/` and `lib/` TypeScript, with floors of 92% statements, 87% branches,
88% functions, and 92% lines.

### Structure

- `lib/` — Unit tests for the one-year core. `Week.test.ts` is data-driven from `data/tests.json` and covers 10,000+ date/week combinations from the original PHP implementation.
- `lib/3year/` — Unit tests for `Series`, `ThreeYear`, `ThreeYearWeek`, and `ThreeYearKeyLoader`.
- `app/` — React tests for routing, the three views, week navigation, the remembered view, and the lectionary switch. `liturgicalDay.test.tsx` also checks ten years of days in both lectionaries.

### Key pitfalls

**Date string format matters.** `new Date("2022-12-25")` parses as **UTC midnight**, which in US timezones resolves to Dec 24 locally. Always use `MM/DD/YYYY` format (`new Date("12/25/2022")`) when constructing dates for `Week` in tests — this matches the format used throughout `data/tests.json`.

**Public APIs are Date-only.** Exported library APIs accept JavaScript `Date`
values and return fresh JavaScript `Date` instances at local midnight. Day.js
is internal only.

**Internal weekday matching uses Sunday = 0.** Day.js's `.day()` returns `0`
for Sunday, and the lectionary datasets use that same convention. Tests that
verify Sunday-matching behavior should assert against `0`.

**Three-year series rolls over at Advent, not January 1.** `Series` is anchored to the liturgical year, so dates before Advent belong to the previous series even if the calendar year has changed.

**Three-year Ordinary Time is date-ranged Propers, not Trinity week math.** For three-year work, use `ThreeYearWeek`/`ThreeYearKeyLoader` rather than assuming the one-year `Week` numbering can be reused after Pentecost.

**Compact layouts need a `matchMedia` stub in tests.** jsdom has no `matchMedia`, so components render the desktop layout unless a test stubs it.

**Some weeks lack a number or data.** `Week.getWeek()` returns `null` for a Christmas that falls on a Sunday, and the three-year datasets have no entry for the Second Sunday after Christmas. `liturgicalDay.ts` handles both.

**Import `App` from `App.tsx` in tests.** `main.tsx` mounts the app as a side effect.

## Styling & Dark Mode

All styles live in `app/App.css`. The app has a light and a dark mode and must remain fully legible in both light and dark mode at every layout:

- **Desktop (> 900px)** — full calendar grid with readings inside the cells, and the whole wheel beside the week's panel. Spacing tightens at 1100px.
- **Compact (≤ 900px)** — tappable date grid with a `.day-panel` for the selected day, and the foot of the wheel above the week's panel. `COMPACT_LAYOUT` in `useMediaQuery.ts` must match this breakpoint, because it also changes the markup. Both apply to screens only, so that a printed month keeps its readings.
- **Phone (≤ 740px)** — two-line site name, tabs on their own row, and everything in one column.

The mode is the `color-scheme` of `<html>`: the device's, unless `data-color-mode` holds the reader's choice. The script in `index.html` sets that attribute before the first paint. Don't use `@media (prefers-color-scheme)` in styles, because it ignores the choice. Paper always follows the device.

### Color rules

When adding or changing any color, background, border, or outline:

1. **Use the custom properties** at the top of `App.css`. Write a color that differs between the modes once, as `light-dark(light, dark)`. The build converts it for browsers without that function.
2. **Liturgical colors come in three strengths.** `cloth-*` with `cloth-full` (Sundays and festivals) or `cloth-tint` (weekdays) colors the calendar and panel, and `fill-*` / `stroke-*` colors the wheel, logo, and dots on navy. All seven colors need all three.
3. **White and black need an edge.** White cloth has gold edges, and in dark mode it is ivory with dark text. White dots on pale and black dots on navy have an outline.
4. **The header, hero, and wheel stay navy in both modes.** The propers below the wheel use the page's colors. Text on the navy areas must not use the page's ink color.
5. **Never show a color without its name.** Every colored cell, wedge and dot names its liturgical color in text, visible or `visually-hidden`. In contrast themes (`forced-colors`), selection must not rely on backgrounds or shadows.
6. **No default link blue.** Links use the ink color with a soft underline.

## Key Domain Notes

- The one-year calendar uses ~57 named liturgical weeks starting with Advent 1. The three-year calendar keeps the same Advent-through-Easter shape, then switches post-Pentecost Sundays to Proper 3-29.
- Public library boundaries use **JavaScript `Date`** values. Internal
  calculations use **Day.js**, whose `.day()` returns `0` for Sunday, matching
  the lectionary datasets directly.
- The one-year lectionary uses the historic 57-week cycle. The three-year lectionary uses Series A/B/C, removes the pre-Lent Gesima season, and maps post-Pentecost Sundays to Proper 3-29 (`58`-`84`).
- Propers can be week-based or fixed-date. Two dates in the same liturgical week share movable propers; festivals and commemorations can also match directly by month/day.
- Liturgical color is stored as a proper entry (type 25) alongside readings.
