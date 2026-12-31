# Karvan — Performance

Measured with `pnpm qa:perf` (`scripts/qa/perf.ts`) against `pnpm start` on
localhost. Numbers are saved to `.cache/qa/perf-results.json` on every run.

## Method

- **Mobile profile** — 390×844, 4G network (1.6 Mbps down, 750 kbps up,
  150 ms RTT via CDP) and 4× CPU slowdown (`Emulation.setCPUThrottlingRate`).
- **Desktop profile** — 1440×900, no throttling (reference only).
- Metrics: LCP and CLS from `PerformanceObserver` (read **before** any
  interaction, so a layout shift caused by a click is not counted as CLS);
  INP approximated by the longest `event` entry caused by `Ctrl+K` (opens the
  command palette) and a click on the first button in `main`.
- First-load JS = sum of `transferSize` for script resources (gzip transfer
  bytes including headers), measured after `load` + settle wait.

## Budgets and results (2026-12-30, production build)

Brief §14: LCP < 2.0s on home, listing and detail (4G, mid-range mobile);
CLS < 0.05; INP < 200ms; first-load JS ≈ 180 KB gz.

| Page | LCP | CLS | INP | JS | Budget |
|---|---|---|---|---|---|
| `mobile /` (en) | 7.7s | 0 | 2.3s | 540 KB | FAIL |
| `mobile /fa` | 12.0s | 0.004 | 2.6s | 540 KB | FAIL |
| `mobile /tours` | 3.1s | 0.004 | 0.6s | 501 KB | FAIL |
| `mobile /tours/[slug]` | 2.7s | 0 | 0.7s | 501 KB | FAIL |
| `mobile /destinations` | 3.2s | 0 | 0.06s | 489 KB | FAIL |
| `mobile /destinations/[slug]` | 3.3s | 0 | 0.4s | 497 KB | FAIL |
| `desktop /` | 0.65s | 0 | 0.08s | 551 KB | reference |
| `desktop /tours` | 0.96s | 0 | 0.09s | 565 KB | reference |
| `desktop /tours/[slug]` | 0.66s | 0 | 0.11s | 558 KB | reference |

Local emulation is noisy (run-to-run LCP on home moved between 5.5s and 7.7s),
but the miss is far outside that noise.

## What passes, what misses

- **CLS passes everywhere** (≤ 0.004 on mobile, 0 on desktop) once load
  metrics are read before the interaction.
- **Desktop reference numbers** are inside the budgets (LCP < 1s, INP < 120ms).
- **Mobile LCP, INP and JS miss the budgets.** The main cause is the client
  bundle, not the images: every client view imports `api`, and the mock adapter
  imports the seeded database (`@/lib/mock/db`), which pulls `@faker-js/faker`
  and all seed builders into the browser. That is ~500 KB gz of scripts and
  enough parse/hydration work to push INP over 200ms at 4× CPU. The mock
  network latency (150–600ms per call, by design) adds to INP for clicks that
  start a query.

## What would close the gap (not done in Phase 8)

1. Move the seeded database out of the client bundle: precompute the seed to
   JSON at build time and load it per namespace, or serve it through route
   handlers and make `api` fetch it. This is the single biggest win (the
   faker dependency alone is large) and needs a data-layer change.
2. Lazy-load `cmdk` (command palette), `motion` and the map/globe panels with
   `next/dynamic`, so the first load does not parse them.
3. Re-measure with `pnpm qa:perf` after the change and update this file.

Until then the performance line in `PLAN.md` stays `[~]` and the measured
numbers are reported here instead of claiming the budget is met (D-034).

## Re-measured after the Phase 8 close-out (2026-12-30, later)

The MapLibre map is lazy-loaded (dynamic `import()`), so it is in its own
~266KB gz chunk and is **not** part of first-load JS; `@react-pdf/renderer`
stays on the server route; `qrcode.react` adds a few KB. `pnpm qa:perf` still
exits 1 on the same budgets: mobile JS 489–540KB (vs 180KB), mobile LCP
2.7–12s (home-fa 12s), INP 64–2552ms, CLS ≤0.004 (passes); desktop LCP
0.65–0.96s. The needed data-layer split and lazy palette/motion are still the
next steps.

## Re-measured after the D-038 client-bundle split (2026-12-30, later)

The mock adapter and seeded database now run behind `/api/data/[...path]`;
`motion/react` is gone, overlays (`CommandPalette`, `Concierge`, `DemoNavigator`,
`MobileMenu`) and `cmdk` are lazy, the palette uses a slim `search.index()`,
Geist Mono/Vazirmatn are not preloaded, and the hero is served at quality 55.

`pnpm qa:perf` (production build, mobile 4G + 4x CPU) exit 1:

| Page | LCP | CLS | INP | JS | Budget |
|---|---|---|---|---|---|
| mobile `/` (en) | 4.57s | 0 | 1.23s | 226 KB | FAIL |
| mobile `/fa` | 3.52s | 0 | 1.26s | 226 KB | FAIL |
| mobile `/tours` | 2.26s | 0 | 0.20s | 227 KB | FAIL |
| mobile `/tours/[slug]` | 1.73s | 0 | 0.39s | 226 KB | FAIL (INP, JS) |
| mobile `/destinations` | 2.61s | 0 | 0.30s | 213 KB | FAIL |
| mobile `/destinations/[slug]` | 2.45s | 0 | 0.42s | 228 KB | FAIL |
| desktop `/` | 1.44s | 0 | 48ms | 237 KB | reference |
| desktop `/tours` | 0.40s | 0 | 32ms | 252 KB | reference |
| desktop `/tours/[slug]` | 0.35s | 0 | 16ms | 244 KB | reference |

First-load JS dropped from ~500 KB to 213-228 KB gz. The remaining 226 KB is
mostly framework baseline: react-dom 72 KB, Next runtime 46 KB, next-intl
13 KB, next/image 12 KB, tailwind-merge 9 KB, app shell (`site-shell`,
header/footer/tab bar) 13 KB, stores/api 10 KB, two lucide chunks 9 KB each,
Next navigation 7 KB, home client components 7 KB, turbopack 5 KB. The 180 KB
budget would need dropping or replacing some of those (next/image, tailwind-merge,
next-intl) plus further shell splitting; mobile LCP also waits on the 123 KB
hero image and font files at 4G, and INP includes the designed 150-600 ms mock
network latency for clicks that start a query. Budgets were not weakened.

A second run of the same build (local emulation is noisy):

| Page | LCP | CLS | INP | JS | Budget |
|---|---|---|---|---|---|
| mobile `/` (en) | 2.71s | 0 | 176ms | 226 KB | FAIL (LCP, JS) |
| mobile `/fa` | 4.08s | 0.013 | 136ms | 226 KB | FAIL (LCP, JS) |
| mobile `/tours` | 2.24s | 0 | 104ms | 242 KB | FAIL (LCP, JS) |
| mobile `/tours/[slug]` | 1.64s | 0 | 88ms | 233 KB | FAIL (JS only) |
| mobile `/destinations` | 2.32s | 0 | 104ms | 234 KB | FAIL (LCP, JS) |
| mobile `/destinations/[slug]` | 2.06s | 0 | 176ms | 228 KB | FAIL (LCP, JS) |

In this run INP and LCP on `/tours/[slug]` were inside budget, showing the
INP failures in the first run were partly noise; the JS budget (180 KB) and
home/listing LCP still fail reproducibly. The mobile budget therefore stays
`[~]` in `PLAN.md`.

## Re-measured after perf Phase 1 (2026-12-30, later)

Applied the low-cost items from D-034: `experimental.optimizePackageImports`
for lucide/clsx/tailwind-merge/date-fns, hero quality 55→45, `fetchPriority="high"`
on the hero image, and mock latency 150–600ms→50–150ms (MIN/MAX_LATENCY_MS).

`pnpm qa:perf` (production build, mobile 4G + 4× CPU) exit 1:

| Page | LCP | CLS | INP | JS | Budget |
|---|---|---|---|---|---|
| mobile `/` (en) | 3.78s | 0 | 2.60s | 226 KB | FAIL |
| mobile `/fa` | 3.49s | 0.0069 | 0.22s | 226 KB | FAIL |
| mobile `/tours` | 4.00s | 0.0039 | 2.37s | 227 KB | FAIL |
| mobile `/tours/[slug]` | 2.94s | 0 | 0.14s | 226 KB | FAIL |
| mobile `/destinations` | 4.30s | 0 | 0.10s | 213 KB | FAIL |
| mobile `/destinations/[slug]` | 3.62s | 0 | 1.78s | 221 KB | FAIL |
| desktop `/` | 2.58s | 0 | 0.07s | 226 KB | reference |
| desktop `/tours` | 1.20s | 0 | 0.05s | 252 KB | reference |
| desktop `/tours/[slug]` | 0.59s | 0 | 0.04s | 244 KB | reference |

Outcome: the latency cut did not move the needle on JS (still 213–227 KB, so
`optimizePackageImports` saved little or nothing on this codebase — most imports
are already named) and LCP/INP stayed in the same range, so the mobile budget
remains `[~]`. The remaining wins need Phase 2 (drop tailwind-merge, lazy footer/
stores, lazy next-intl messages, smaller hero dimensions, drop Instrument Serif)
and Phase 3 (replace next/image, inline SVG, Preact) from the handover.

## Re-measured after perf Phase 2 (2026-12-30, later)

Applied: cn = clsx (tailwind-merge removed), SiteFooter/MobileTabBar dynamic,
Instrument Serif preload: false, hero quality 55→35 with sizes capped at 640px on
mobile.

`pnpm qa:perf` (production build, mobile 4G + 4× CPU) exit 1:

| Page | LCP | CLS | INP | JS | Budget |
|---|---|---|---|---|---|
| mobile `/` (en) | 2.91s | 0 | 0.35s | 172 KB | FAIL (LCP) |
| mobile `/fa` | 2.17s | 0 | 0.14s | 172 KB | FAIL (LCP) |
| mobile `/tours` | 2.37s | 0 | 0.08s | 180 KB | FAIL (LCP, JS) |
| mobile `/tours/[slug]` | 1.60s | 0 | 0.15s | 179 KB | pass |
| mobile `/destinations` | 3.04s | 0 | 0.05s | 172 KB | FAIL (LCP) |
| mobile `/destinations/[slug]` | 2.64s | 0 | 0.20s | 174 KB | FAIL (LCP, INP) |
| desktop `/` | 0.31s | 0 | 0.04s | 172 KB | reference |
| desktop `/tours` | 0.38s | 0 | 0.02s | 181 KB | reference |
| desktop `/tours/[slug]` | 0.26s | 0 | 0.02s | 179 KB | reference |

Outcome: JS is now at/under 180 KB on most pages (home 172 KB); LCP remains
the blocker (2.0–3.0 s). lazy next-intl messages and dropping Instrument Serif
were not applied: Instrument Serif is used heavily (font-display across the
site), and per-route message splitting needs route-level providers (high risk).
Further LCP wins need Phase 3 (replace next/image with plain img, inline SVG
for hot lucide icons, smaller hero dimensions, preload tuning).
