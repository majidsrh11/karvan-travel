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
