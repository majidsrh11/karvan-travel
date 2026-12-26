# Karvan — Handover

Everything a fresh session needs to continue. Updated at the **end of Phase 5**
(commit `f9d12f9`): §8.1–§8.17 of the brief is built and verified. **Next is
Phase 6 (traveler area)** — read `docs/phases/phase-6-traveler-area.md`.
Update this file at the end of every phase.

- **Repo**: `https://github.com/majidsrh11/karvan-travel` (public, branch `main`)
- **Folder**: `C:\majid\Karvan\karvan-travel`
- **Brief**: `docs/BRIEF.md` (copy of `C:\majid\Karvan\KARVAN-travel-template-prompt.md`)
- **Rules for every session**: `.github/copilot-instructions.md`
- **Package manager**: pnpm 12.29.0 only. Never npm.

## Where to read first

1. `PLAN.md` — the checklist; `[x]` done, `[~]` partly done with the gap stated.
2. `docs/DECISIONS.md` — 21 decisions already made; do not re-litigate.
3. `docs/LESSONS.md` — 44 lessons; read the ones for the area you touch.
4. `docs/STACK.md` — pinned versions.
5. This file — status and the next phase brief.

## Commits so far

| Commit | Content |
|---|---|
| `bd343fb` | Next.js scaffold |
| `9205b0a` | Phase 0: pnpm, route registry, PLAN, docs skeleton |
| `4d8d654` | Phase 1: tokens, presets, i18n/RTL, UI primitives, brand, `/design-system` |
| `c61912a` | Phase 2: schemas, seeded db, service layer, image pipeline |
| `6bd7a80` | Phase 2: simulated latency + seeded error toggle |
| `dba8ef0` | Phase 3: header, mega menus, palette, concierge, footer, demo navigator |
| `319b57e` | Phase 4: public site (25 routes) |
| `8b39046` | Phase 4: full home sections, map/list views, quick view, lightbox, route map, itinerary print |
| `6bbaf18` | Docs: this handover, real README, `.env.example` |
| `6e8aa0f` | Phase 4 fixes: `/help` search filters on `?q=`, `#departures` anchor resolves |
| `3e95f5b` | Docs: handover marks Phase 4 complete |
| `f9d12f9` | Phase 5: checkout, auth and system pages |
| `2e5c804` | Docs: Phase 6 (traveler area) session brief |

Working tree clean, `main` in sync with `origin/main` as of this file.

**Pending doc edit (not committed yet):** the Phase 6 brief
`docs/phases/phase-6-traveler-area.md` now has a mandatory section "Record
every lesson in UpFork at once" — each lesson added to `docs/LESSONS.md` must
also be created right away as a private draft with the MCP tool `draft_lesson`
(server `majid.upfork.dev`, no product, kind `tools`, `learned_by: ai`,
search `search_lessons` first, 10 drafts a day, list drafts in the final
report, publishing is done by the user on upfork.dev/developer/lessons).
This rule is **for the Karvan project only** (rule 12 in the user's rules).

## What exists (verified)

### Foundation
- Next.js 16.5.1 App Router under `src/app/[locale]`, React 19.3.1, TypeScript 5,
  Tailwind v4. `next typegen && tsc --noEmit` is the typecheck script (L-006).
- `src/config/routes.ts` — single route registry (~110 routes) powering the Demo
  Navigator, `/sitemap` and QA.
- Tokens in `src/styles/globals.css`: OKLCH, light + dark, six presets
  (Firouzeh, Lapis & Gold, Sahara, Fjord, Jungle, Noir Luxe).
- i18n: `en` + `fa`, messages split into `<locale>.json`, `.shell.json`,
  `.pages.json`, `.home.json` and deep-merged in `src/i18n/request.ts`.
- UI primitives in `src/components/ui/` over `@base-ui/react` (not Radix).
- Brand: `src/components/brand/logo.tsx` (full/mark/mono/inverted),
  `src/app/icon.svg`, `manifest.ts`, `opengraph-image.tsx`.

### Data
- `src/lib/schemas/index.ts` — zod schemas for every entity.
- `src/lib/mock/` — seeded db (fixed faker seed): 31 destinations, 48 tours
  (12 hand-written flagship + 36 generated), 535 departures, 150 customers,
  321 bookings, 900 reviews with **computed** tour ratings, 24 stays, 60 leads,
  30 help articles, 18 journal posts, 40 support threads, audit events.
- `src/lib/api/` — `types.ts` (KarvanApi contract), `mock-adapter.ts`,
  `http-adapter.ts`, `client.ts` (picks the adapter), `hooks.ts` (React Query),
  `mock-network.ts` (150–600 ms delay + seeded error, browser only).
- `src/lib/format/index.ts` — currency (IRT labelled as toman, L-016), numbers,
  Jalali dates.
- `src/lib/ai/index.ts` — `AiProvider` + `MockAIProvider` for the concierge.

### Shell (Phase 3)
`src/components/site/`: `site-header` (scroll morph, hide-on-scroll),
`mega-menu` + `use-hover-intent`, `header-utilities` (currency/language popover),
`mobile-menu` + bottom tab bar, `command-palette` (cmdk, ⌘K and `/`),
`concierge`, `site-footer` + `footer-newsletter` + `footer-currency`,
`demo-navigator` (gated by `NEXT_PUBLIC_DEMO_MODE`), `cookie-consent`,
`back-to-top`, `route-progress` + offline banner, `toast-provider`, `site-shell`.

### Pages (Phase 4) — 23 route folders under `[locale]/(site)`
`/`, `/tours`, `/tours/[slug]`, `/destinations`, `/destinations/[slug]`,
`/travel-styles/[slug]`, `/deals`, `/journal`, `/journal/[slug]`, `/about`,
`/contact`, `/help`, `/help/[category]/[article]`, `/legal/[slug]`,
`/credits`, `/sitemap`, `/gift-cards`, `/partners`, `/careers`, `/compare`,
`/track-booking`, `/plan-a-trip`, `/design-system`.

Home has all 15 sections of brief §8.1. Listing has grid/list/map + quick view +
load-more. Detail has lightbox, route map, section nav, print-to-PDF itinerary.

### Images
31 of 267 slots have files (`public/images/*.avif|.webp`), 31 credits in
`docs/CREDITS.md`. Pipeline: `pnpm images:fetch` (Openverse → Wikimedia),
`images:build` (sharp), `images:sheets` (HTML contact sheets), plus
`scripts/images/quality.ts` with 7 tests. See `docs/IMAGES.md` for the honest
inventory and the four fixes to apply when filling the rest.

## Verification that must pass

```powershell
pnpm typecheck        # next typegen && tsc --noEmit
pnpm lint             # must be 0 errors AND 0 warnings
$env:KARVAN_MOCK_INSTANT="1"; pnpm test:run   # 90 tests (Phase 5 baseline)
pnpm build
```

In Git Bash: `KARVAN_MOCK_INSTANT=1 pnpm test:run`, `PORT=3005 pnpm start`,
then `QA_BASE="http://localhost:3005" node scripts/qa-phaseN.mjs`.

QA scripts (need a running server, `$env:PORT="3005"; pnpm start`):

- `scripts/qa-phase4.mjs` — 25 public routes, real 404s vs `?_rsc=` prefetch
  misses separated (L-030). 25/25 clean.
- `scripts/qa-phase4b.mjs` — home sections, listing views, quick view, map
  markers, lightbox, section nav. 6/6 clean, all interactions verified.
- `scripts/qa-phase4c.mjs` — `/help?q=` really filters, and every scrollspy
  anchor resolves and scrolls. Prints `ALL GOOD`.
- `scripts/qa-phase5.mjs` — checkout, auth and system pages in both locales.
  27/27 checks clean. `scripts/qa-phase6.mjs` does not exist yet.

Playwright uses the installed Chrome (`chromium.launch({ channel: "chrome" })`)
because the bundled Chromium download times out here (L-009).

## Known gaps (all tracked in PLAN.md as `[~]`)

| Area | Gap | Planned |
|---|---|---|
| Images | 236 of 267 slots have no file; tour cards show the branded placeholder | Phase 8 |
| Map | Basemap is a styled panel; markers + geometry are real | Phase 8 (MapLibre) |
| Itinerary PDF | Print-ready document, not a branded PDF | Phase 8 (`@react-pdf/renderer`) |
| Voucher / invoice | Print-ready text download, not a branded PDF | Phase 8 |
| Announcement bar | Not built (countdown + rotating messages, brief §7.1) | Phase 8 |
| Wishlist / compare popovers | Counters work; preview panels need client tour data | Phase 6 |
| Help articles in palette | Still not included | Phase 8 |
| App store badges | Text pills, not artwork; QR is a decorative pattern | Phase 8 |

## Phase 6 — Traveler area (next, not started)

The session prompt is `docs/phases/phase-6-traveler-area.md`.
- Not built yet: the account shell (sidebar / bottom tabs, tier card) and the
  pages overview, trips, trip detail, wishlist, payments, rewards, reviews,
  travelers, messages, notifications, settings ×4.
- `scripts/qa-phase6.mjs` does not exist yet; the session must create it.
- A booking lives in browser `localStorage` (L-040, L-042); account pages that
  show a booking need a client fallback.
- Every lesson (from L-045) goes into `docs/LESSONS.md` **and** into UpFork as a
  `draft_lesson` draft right away (see the section in the Phase 6 brief and the
  pending doc edit above).
- After the session: the leader runs typecheck, lint, tests, build, starts the
  server on port 3005, runs `scripts/qa-phase6.mjs`, reads screenshots and docs,
  then asks the user before commit and push.

## Phase 5 — Booking & auth (complete)

Status: built, verified and committed as `feat(phase-5)` (`f9d12f9`). 
- Files: `src/app/[locale]/(checkout)/`, `src/app/[locale]/(auth)/`,
  `src/app/[locale]/{not-found,error,maintenance,coming-soon,offline}.tsx`,
  `src/components/{checkout,auth,system}/`, `src/lib/{auth,checkout}/`,
  `messages/*.{checkout,auth,system,forms}.json`, `scripts/qa-phase5.mjs`.
- Checks: typecheck, lint (0 errors, 0 warnings), 90 tests, build all exit 0.
- QA: `QA_BASE="http://localhost:3005" node scripts/qa-phase5.mjs` → `27/27 checks clean`.
- Known gap: voucher and invoice are print-ready text downloads, not branded PDF
  (Phase 8, same as the itinerary).
- Lessons added in this phase: L-037 … L-044.
- New lesson: a booking created in `/checkout` lives in browser `localStorage`;
  any server page that must show it (account, admin) needs a client fallback
  (L-040, L-042).

### Original Phase 5 brief (kept for reference)

Read brief §8.15, §8.16, §8.17 before starting. Build:

### Checkout — `[locale]/(checkout)/checkout`
Focused layout: logo, step indicator, secure badge, help link; **no site footer**.
Steps via `?step=travelers|extras|payment|review`, persistent order summary
(tour, dates, travellers, add-ons, coupon, price breakdown, deposit vs balance,
hold timer). Payment step: card form with live preview flip, PayPal / Apple Pay /
Google Pay mock buttons, bank transfer instructions, USDT (TRC-20) with QR and
countdown, "pay in 3" schedule preview, billing address, promo/gift card, terms.

### Success and failure
`/checkout/success/[ref]` — boarding-pass confirmation with QR, booking ref
(mono), next-steps checklist, `.ics`, voucher/invoice download, share.
`/checkout/failed` — reason, retry, alternatives, support link.
**The booking must appear in `/account/trips` and `/admin/bookings`** — use
`api.bookings.create` so the shared mock db stays consistent.

### Auth — `[locale]/(auth)/*`
Split-screen: 55% photo (`auth-1` … `auth-6` slots already in the manifest) with
location chip and rotating quote; form panel with "← Back to site".
`/login` (email/password, Google/Apple/Facebook, magic-link CTA, demo-credentials
chip), `/register` (strength meter, country, terms), `/forgot-password`,
`/reset-password`, `/verify-email` (resend cooldown), `/two-factor` (6-digit OTP,
paste, auto-submit, recovery code, trust device), `/magic-link`, `/onboarding`
(3 steps: interests, budget & pace, home airport + currency).
zod validation, inline errors, loading states, **no SaaS copy**.

### System pages
`not-found.tsx` (desert dunes, huge serif 404, search, destination chips),
`error.tsx` + `global-error.tsx` (retry, status link, mono error id),
`/maintenance`, `/coming-soon`, `/offline`.

### Constraints learned the hard way (do not repeat)
- Layouts under `[locale]` must contain **no** params/headers/translations
  (L-020); pages call `setRequestLocale` themselves.
- `new Date()` and `Math.random()` anywhere during prerender fail the build
  (L-021, L-022, L-028). Read the year via `<CopyrightYear>`.
- Every dynamic route needs a non-empty `generateStaticParams`; single segments
  take `{ slug: "x" }`, not arrays (L-026).
- Pages reading `searchParams` need `export const instant = false` (L-027).
- A wrong i18n namespace renders the raw key and passes all four checks
  (L-031) — probe rendered text.
- QA must separate real 404s from `?_rsc=` prefetch misses (L-030).
- JSON message files are only validated at build time (L-029); parse them after
  editing.

### Definition of done for Phase 5
All four checks exit 0, a QA script covers every new route in both locales with
no overflow/broken images/raw keys/real 404s, screenshots reviewed, lessons and
decisions appended, `PLAN.md` ticked with honest `[~]` for anything deferred,
committed as `feat(phase-5): …` and pushed.
