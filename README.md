# Karvan — travel & tour operator template

A bilingual (English / Persian) booking website, traveller account area and
operations console for travel agencies and tour operators. Built with Next.js 16
(App Router), React 19, TypeScript and Tailwind CSS v4.

> **Status: work in progress.** Phases 0–6 of 8 are complete and Phase 7 (ops
> console) has its shell, dashboard, bookings module and departures module. The
> other ops modules (tours, finance, settings, …) are the next step. See
> [`docs/HANDOVER.md`](docs/HANDOVER.md) for exactly what exists, what is
> missing and what to do next, and [`PLAN.md`](PLAN.md) for the checklist.

## Quick start

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Requires Node 22+ and pnpm 12 (the only package manager this repo uses).

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | `next typegen && tsc --noEmit` |
| `pnpm lint` | ESLint (must stay at zero errors **and** zero warnings) |
| `pnpm test:run` | Vitest, 132 tests |
| `pnpm verify` | typecheck → lint → tests → build |
| `pnpm images:fetch` | Download photography into `.cache/images-raw` |
| `pnpm images:build` | Optimise to AVIF/WebP + write `image-meta.json` |
| `pnpm images:sheets` | HTML contact sheets for visual review |

## Layout

```
src/
  app/[locale]/            # en (no prefix) and fa (/fa, RTL)
    (site)/                # public site: header, footer, 23 route folders
  components/
    ui/                    # Base UI primitives, restyled to Karvan tokens
    site/                  # header, mega menus, palette, footer, cards, widgets
    home/                  # the fifteen home sections
    brand/ motion/ media/ icons/ theme/
  config/routes.ts         # single route registry
  i18n/                    # routing, request config, navigation
  lib/
    api/                   # typed service layer: mock + http adapters
    mock/                  # seeded database, generators, image metadata
    schemas/               # zod schemas (single source of truth for types)
    format/ ai/
  stores/                  # zustand: currency, recently viewed, demo, overlays
  styles/globals.css       # OKLCH tokens, six theme presets
messages/                  # en/fa split by area (.json, .shell, .pages, .home)
scripts/                   # image pipeline + Playwright QA
docs/                      # BRIEF, HANDOVER, STACK, DECISIONS, LESSONS, IMAGES, CREDITS
```

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Point the app at a real API; unset means the mock adapter |
| `NEXT_PUBLIC_DEMO_MODE` | `false` hides the Demo Navigator |
| `NEXT_PUBLIC_SITE_URL` | Base URL used for metadata |
| `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY` | Optional; the image fetcher currently uses the keyless providers |
| `KARVAN_MOCK_INSTANT` | `1` disables the simulated latency (used by tests) |

Copy `.env.example` if present; no secrets are committed.

## Docs

- [`docs/HANDOVER.md`](docs/HANDOVER.md) — status, gaps, next phase
- [`docs/BRIEF.md`](docs/BRIEF.md) — the full product brief
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — 28 recorded decisions
- [`docs/LESSONS.md`](docs/LESSONS.md) — 56 verified lessons from this build
- [`docs/IMAGES.md`](docs/IMAGES.md) — image pipeline and what is still missing
- [`docs/STACK.md`](docs/STACK.md) — pinned versions
- [`docs/CREDITS.md`](docs/CREDITS.md) — photo credits

## Photography

Demo photography is downloaded from Openverse and Wikimedia Commons into this
repository and credited in `docs/CREDITS.md`; **it is for preview only**. 31 of
267 slots are filled; the rest render the branded placeholder until Phase 8.

## License

Not yet chosen. Do not redistribute until a license file is added.
