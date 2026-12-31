# Karvan — travel & tour operator template

A bilingual (English / Persian) booking website, traveller account area and
operations console for travel agencies and tour operators. Built with Next.js 16
(App Router), React 19, TypeScript and Tailwind CSS v4.

> **Status:** the public site, checkout, auth, traveller area and full ops
> console are built (Phases 0–7). Phase 8 (Polish & QA) added the QA scripts,
> fixed missing admin translations and a dead email-template route, generated
> the screenshot contact sheets and the 16 marketplace screenshots, and updated
> the docs. Known limits are listed in [`docs/HANDOVER.md`](docs/HANDOVER.md):
> performance budgets (D-034) and the full photo contact-sheet review are still
> open; all 267 photo slots are filled and the map uses MapLibre tiles.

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
| `pnpm qa:screens` | Screenshots every route; key pages at 390/768/1440 × light/dark × en/fa; PNG contact sheets; 16 marketing shots |
| `pnpm qa:a11y` | axe-core on every route; fails on any serious/critical violation |
| `pnpm qa:links` | Crawls every route: no 404s, no `href="#"`, no console errors |
| `pnpm images:fetch` | Download photography into `.cache/images-raw` |
| `pnpm images:build` | Optimise to AVIF/WebP + write `image-meta.json` |
| `pnpm images:sheets` | HTML contact sheets for visual review |

QA scripts need a production server on port 3005:

```bash
pnpm build
PORT=3005 pnpm start
QA_BASE=http://localhost:3005 pnpm qa:screens
QA_BASE=http://localhost:3005 pnpm qa:a11y
QA_BASE=http://localhost:3005 pnpm qa:links
```

They use the installed Chrome channel by default (`QA_CHANNEL=chrome`, L-009).
Outputs: `.cache/qa/`, `.cache/qa/sheets/` (contact sheets) and
`marketing/screenshots/`.

## Layout

```
src/
  app/[locale]/            # en (no prefix) and fa (/fa, RTL)
    (site)/                # public site: header, footer, 23 route folders
  components/
    ui/                    # Base UI primitives restyled to Karvan tokens
    site/ home/ admin/ account/ checkout/ auth/ brand/ motion/ theme/
  config/routes.ts         # single route registry
  i18n/                    # routing, request config, navigation
  lib/
    api/                   # typed service layer: mock + http adapters
    mock/                  # seeded database, generators, image metadata
    schemas/               # zod schemas (single source of truth for types)
    format/ ai/ auth/ checkout/ account/
  stores/                  # zustand: currency, recently viewed, overlays
  styles/globals.css       # OKLCH tokens, six theme presets
messages/                  # en/fa split by area (.json, .shell, .pages, .home, .admin, ...)
scripts/                   # image pipeline + Playwright QA (scripts/qa/)
docs/                      # BRIEF, HANDOVER, STACK, DECISIONS, CUSTOMIZATION, LESSONS, IMAGES, CREDITS
marketing/screenshots/     # 16 marketplace shots (1440×900, light-en + dark-fa)
```

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Point the app at a real API; unset means the mock adapter |
| `NEXT_PUBLIC_DEMO_MODE` | `false` hides the Demo Navigator |
| `NEXT_PUBLIC_SITE_URL` | Base URL used for metadata |
| `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY` / `PIXABAY_API_KEY` | Optional image provider keys; the fetcher falls back to keyless Openverse and Wikimedia |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Reserved map style URL |
| `KARVAN_MOCK_INSTANT` | `1` disables the simulated latency (used by tests) |

Copy `.env.example` if present; no secrets are committed.

## Demo accounts

Demo credentials are declared once in `src/lib/auth/validation.ts`
(`DEMO_ACCOUNTS`). The login page shows demo chips for the traveller and admin
accounts; use them instead of typing a password. The Demo Navigator (when
`NEXT_PUBLIC_DEMO_MODE=true`) lists every route, switches role and resets demo
data.

## Docs

- [`docs/HANDOVER.md`](docs/HANDOVER.md) — status, gaps, next steps
- [`docs/BRIEF.md`](docs/BRIEF.md) — the full product brief
- [`docs/CUSTOMIZATION.md`](docs/CUSTOMIZATION.md) — brand, themes, fonts, locales, API, QA
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — recorded decisions (D-001 … D-032)
- [`docs/LESSONS.md`](docs/LESSONS.md) — verified lessons from this build (68)
- [`docs/IMAGES.md`](docs/IMAGES.md) — image pipeline and what is still missing
- [`docs/STACK.md`](docs/STACK.md) — installed versions
- [`docs/CREDITS.md`](docs/CREDITS.md) — photo credits

## Photography

Demo photography is downloaded from Pixabay (plus earlier Openverse and
Wikimedia Commons picks) into this repository and credited in
`docs/CREDITS.md`; **it is for preview only**. All 267 slots are filled. See
`docs/IMAGES.md`.

## License

Not yet chosen. Do not redistribute until a license file is added.
