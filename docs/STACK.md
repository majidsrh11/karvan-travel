# Karvan — Stack

Versions pinned in `package.json` and `pnpm-lock.yaml`. `npm view` was used to
check latest stable versions at the start of the build (2026-12-14); this file
lists what is actually installed and used. Never use canary/beta.

## Core

| Package | Version | Notes |
|---|---|---|
| next | 16.5.1 | App Router, Turbopack, Cache Components, typed routes |
| react / react-dom | 19.3.1 | React Compiler on |
| typescript | 5.9.x (`^5`) | `strict: true`; TypeScript 7 was skipped (D-001) |
| tailwindcss | 4.3.3 | CSS-first `@theme`, OKLCH tokens |
| @tailwindcss/turbopack | 4.3.3 | CSS loader for Turbopack |
| pnpm | 12.29.0 | only package manager (D-003) |

## Application libraries (installed)

| Package | Version | Used for |
|---|---|---|
| next-intl | 4.17.3 | `en` + `fa` routing, messages, RTL direction |
| next-themes | 0.4.6 | `.dark` class, no-flash theme |
| @base-ui/react | 1.9.0 | UI primitives in `src/components/ui/` (D-009) |
| zod | 4.6.7 | schemas and inferred types (`src/lib/schemas/`) |
| @tanstack/react-query | 5.108.7 | hooks over the service layer |
| zustand | 5.1.0 | persisted client stores + localStorage overlays |
| date-fns / date-fns-jalali | 4.4.0 / 4.4.0-2 | Gregorian and Jalali formatting |
| motion | 15.0.2 | installed earlier; no longer imported by the client - `src/components/motion/primitives.tsx` uses IntersectionObserver + CSS (D-038) |
| lucide-react | 1.91.0 | UI icons (brand marks are hand-drawn, D-016) |
| cmdk | 1.1.1 | command palette |
| sonner | 2.0.8 | installed earlier; the `ToastProvider` is no longer mounted (`toast.*` has no callers in `src`), so it is out of the first-load bundle (D-038) |
| class-variance-authority | 0.7.1 | component variants |
| clsx / tailwind-merge | ^2.1.1 / ^3.3.1 | class composition |
| @faker-js/faker | 10.6.0 | seeded mock database |
| sharp | 0.35.6 | image optimisation and QA contact sheets |
| maplibre-gl | 6.23.1 | tour map basemap with OSM raster tiles, lazy-loaded (`TourMapPanel`); its worker ships in `public/maplibre/` |
| @react-pdf/renderer | 4.9.2 | branded itinerary PDF route (`/api/itinerary/[slug]`, server only) |
| qrcode.react | 4.2.0 | real scannable QR in the app band (`AppBand`) |
| Vazirmatn (TTF, OFL) | 33.0.3 | embedded font for the PDFs in `public/fonts/` (same family as the site) |

## Quality

| Package | Version | Notes |
|---|---|---|
| vitest | 3.2.7 (^3.2.4) | 133 unit/behaviour tests; Vitest 5 skipped (D-002) |
| @testing-library/react | 16.3.x | component tests (jsdom) |
| @testing-library/jest-dom | 6.9.x | matchers |
| @testing-library/user-event | 14.6.x | interactions |
| jsdom | 27.1.0 | DOM for tests |
| eslint | 10.x | flat config; must stay at zero errors and warnings |
| eslint-config-next | 16.5.1 | Next rules |
| playwright | 1.66.0 | QA scripts; launches installed Chrome (`channel: "chrome"`, L-009) |
| axe-core | 4.14.1 | present transitively via `eslint-plugin-jsx-a11y`; `qa:a11y` injects it from `node_modules/.pnpm` (L-068) |
| tsx | 4.23.16 | runs TypeScript scripts and QA scripts (CJS; wrap in `main()`, L-012) |

## Not installed in this build (and what was used instead)

The brief listed more packages than this build needed. These are **not**
dependencies of the repo; the gaps are recorded in `docs/DECISIONS.md` and
`docs/HANDOVER.md`:

- `react-hook-form`, `@hookform/resolvers`, `react-phone-number-input` — forms
  use controlled React state with zod validation.
- `@tanstack/react-table`, `@tanstack/react-virtual` — admin tables use the
  shared `DataTable` in `src/components/admin/data-table.tsx`.
- `nuqs` — listing filters use plain URL search params.
- `recharts` — dashboard charts are hand-built SVG components in
  `src/components/admin/charts.tsx`.
- `react-day-picker`, `embla-carousel-react`, `yet-another-react-lightbox`,
  `vaul`, `@dnd-kit/*`, `@tiptap/react`, `react-dropzone`, `cobe`,
  `react-map-gl`, `lenis`, `canvas-confetti`,
  `@dicebear/*`, `flag-icons` — replaced by lightweight in-repo components.
  `maplibre-gl`, `@react-pdf/renderer` and `qrcode.react` were added on
  2026-12-30 to close the map, PDF and QR gaps (D-037). See `PLAN.md` and
  `docs/HANDOVER.md`.
- `@axe-core/playwright` — `scripts/qa/a11y.ts` injects the transitive
  `axe-core` file instead; no extra dependency is needed.
- shadcn CLI output — UI primitives are hand-written Base UI wrappers (D-009).
