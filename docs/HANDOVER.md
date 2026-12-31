# Karvan — Handover

Everything a fresh session needs to continue. Updated at the **final Phase 8
close-out (2026-12-30)**: the template is complete — public site, checkout/auth,
traveler area and ops console are built and verified, plus six Phase 8 QA
scripts (`qa:screens`, `qa:a11y`, `qa:links`, `qa:motion`, `qa:states`,
`qa:perf`), the docs set and the 16 marketing screenshots. Checks on the final
build: typecheck 0, lint 0, 133 tests, build 0 with 0 `MISSING_MESSAGE`,
links 121/121, a11y 130/130, screens 332/332, motion 121/121 + key pages 9/9,
states 81/81. `qa:perf` measures the performance budgets and the mobile
profile misses them (D-034, `docs/PERFORMANCE.md`). Remaining gaps stay listed
in `PLAN.md` as `[~]` / `[ ]`: mobile performance budgets (D-034), the full
contact-sheet review of the 267 images and 10 partly built upgrade-matrix rows
(list in "Upgrade matrix round 1" below). All 267 image slots are filled
(Pixabay, 2026-12-31); the MapLibre basemap, branded itinerary PDF and real QR
are closed (D-037).
Update this file at the end of every phase.

- **Repo**: `https://github.com/majidsrh11/karvan-travel` (public, branch `main`)
- **Folder**: `C:\majid\Karvan\karvan-travel`
- **Brief**: `docs/BRIEF.md` (copy of `C:\majid\Karvan\KARVAN-travel-template-prompt.md`)
- **Rules for every session**: `.github/copilot-instructions.md`
- **Package manager**: pnpm 12.29.0 only. Never npm.

## Where to read first

1. `PLAN.md` — the checklist; `[x]` done, `[~]` partly done with the gap stated.
2. `docs/DECISIONS.md` — 37 decisions already made; do not re-litigate.
3. `docs/LESSONS.md` — 73 lessons; read the ones for the area you touch.
4. `docs/STACK.md` — pinned versions.
5. `docs/PERFORMANCE.md` — measured LCP/CLS/INP/JS numbers and why the mobile
   budgets miss (D-034).
6. This file — status and the next phase brief.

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
| `9ac452b` | Phase 6: traveler area (16 `/account` routes, data layer, QA, lessons L-045..L-048) |
| `63ecf2d` | Phase 7 step 1: ops shell + dashboard with computed analytics (lessons L-049..L-051) |
| `c880c4f` | Phase 7 step 2: bookings module — six routes, data layer, QA, lessons L-052..L-054 |
| `df83987` | Phase 7 step 3: departures module — list, calendar, manifest, QA, lessons L-055..L-056 |
| `8dafd74` | Phase 7 close: widget configure, overlays, QA 203/203 |
| `7b73bb8` | Phase 8: QA scripts, a11y fixes, admin messages + email-template route, docs, marketing screenshots |
| `c4962b2` | Phase 8 follow-up: motion/states/perf QA, announcement bar, header popovers, palette help, store badges, L-070/L-071 |
| `55a70f7` | Docs: handover commits table and Phase 8 follow-up section |
| `0d8e217` | Phase 8 close-out: MapLibre map + OSM tiles, branded PDF route, real QR, `dest-santorini-1`, L-072/L-073 |
| `f3bded5` | Phase 8 follow-up: server data gateway, bundle split (226 KB JS), PDF overlap fix, QR a11y, QA timing, L-074..L-079, D-038 |
| `830af3a` | Strict `qa:motion` normal pass, finite hold-timer pulse, L-080, D-035/D-038 notes |
| `b1a9d10` | Docs: record the strict motion audit commit in the handover |
| `d93936a` | Docs: correct the handover hash row for the motion audit commit |

Everything through `830af3a` is pushed to `origin/main`; the working tree is
clean.

## Phase 8 follow-up — strict motion audit (2026-12-30, commit `830af3a`)

- `qa:motion` normal pass is strict again: measures `maxDuration` (animation +
  transition) and fails on > 1.0s **or** any infinite animation. It keeps the
  `networkidle` wait so loading skeletons' transient pulse is not counted.
- Fixed `/checkout` instead of the test: the hold-timer dot's `animate-pulse`
  (2s infinite) is now `animate-hold-pulse` (`hold-pulse 0.9s … 1` in
  `src/styles/globals.css`) with `key={secondsLeft}`, so it beats once per tick
  with no infinite animation (L-080).
- Re-run: typecheck 0, lint 0 errors, build 0 (0 `MISSING_MESSAGE`),
  `qa:motion` exit 0 — reduced 121/121 clean, normal 9/9 under 1.0s with no
  infinite animation (`/checkout longest=0.90s infinite=0`, top sites 0.70s).
- Docs: L-080 in both lesson files, D-035/D-038 notes, Batch 5 queue adds L-080.

## Phase 8 status snapshot — 2026-12-30 (perf budget still open)

Snapshot at the end of the strict-motion round, so the next session can resume
without re-reading the whole handover. Nothing in this section changes code;
the perf work below is **planned, not done**.

### Done and verified (Phase 8)
- QA scripts green: `qa:links` 121/121, `qa:a11y` 130/130, `qa:screens`
  332/332, `qa:states` 81/81, `qa:motion` reduced 121/121 + normal 9/9
  (strict: no infinite animation, longest 0.90s).
- `qa:perf` runs but **fails** the mobile budgets: JS 213–228 KB (budget 180 KB),
  LCP 1.6–4.6s (budget 2.0s), INP up to 2.6s (budget 200ms); CLS passes (≤0.004);
  desktop reference is inside budget. Numbers and breakdown in
  `docs/PERFORMANCE.md`.
- Data-layer split (D-038): seeded db + faker behind `/api/data/[...path]`;
  first-load JS 540 → 226 KB gz; motion/react removed; overlays and cmdk lazy;
  Geist Mono / Vazirmatn not preloaded; hero at quality 55.
- MapLibre basemap, branded PDF (`@react-pdf/renderer`, Vazirmatn embedded),
  real QR (`qrcode.react`), announcement bar, wishlist/compare popovers,
  help articles in the palette, store badges — all closed (D-036, D-037).
- Images: 32 of 267 slots filled at snapshot time; all 267 filled on 2026-12-31
  (Pixabay adapter, `docs/CREDITS.md` 267 rows).
- Lessons: 80 (L-001..L-080). UpFork drafts: Batches 3/4/5 still blocked by the
  10/day cap on 2026-12-30; retry the next day (`docs/lessons/DRAFT-QUEUE.md`).
- Commits pushed to `origin/main` through `d93936a`; working tree clean.

### Remaining to make the mobile perf budgets green (`qa:perf` exit 0)
1. **JS ≤ 180 KB** (need ≈35–48 KB off the current 213–228 KB). Breakdown of
   the baseline: react-dom 72, Next runtime 46, next-intl 13, next/image 12,
   tailwind-merge 9, app shell 13, stores/api 10, two lucide chunks 9 each,
   Next nav 7, home client 7, turbopack 5.
2. **LCP < 2s** on home/listings (currently 1.6–4.6s); home waits on a 123 KB
   hero at 4G and the font files.
3. **INP < 200ms** (currently up to 2.6s); partly the designed 150–600 ms mock
   latency on clicks that start a query.

Plan (options and cost per item are in the chat that produced this snapshot;
short form here):
- **Phase 1 — low cost, ≈10–20 KB + LCP (≈1–2 days):**
  `experimental.optimizePackageImports` for lucide/clsx/tailwind-merge/date-fns
  (1 line), hero quality 55→40–45, preload hero with fetchpriority high, reduce
  mock latency to 50–150 ms.
- **Phase 2 — medium, ≈20–30 KB (≈2–4 days):** drop tailwind-merge (cn = clsx),
  lazy footer/tab bar and stores/api, lazy next-intl messages, smaller hero
  dimensions for mobile, drop Instrument Serif if little used. Re-run
  `pnpm qa:perf` after each item.
- **Phase 3 — large, ≈30 KB+ (≈3–5 days, only if Phase 1+2 miss 180 KB):**
  replace next/image with plain `<img>` (rewrite `KarvanImage`), inline SVG for
  hot lucide icons, Preact alias (high risk, compat bugs).
- Budgets are **not** weakened; `PLAN.md` perf line stays `[~]` until exit 0.

### Other open items
- Image slots: 235 of 267 were missing at snapshot time; all 267 filled on
  2026-12-31 (Pixabay adapter, 8 contact sheets, 267 credits rows).
- UpFork: send Batches 3/4/5 next day (10/day cap).
- `sonner` + `src/components/site/toast-provider.tsx` remain unused in the repo.

### Next move for the next session
1. `git remote -v && git ls-remote --heads origin` (rule 13).
2. Retry UpFork `draft_lesson` batch (Batch 3 first 10).
3. Start perf Phase 1 (low-cost items), re-run `pnpm qa:perf` after each.

## Images filled, perf Phase 1+2, docs sync — 2026-12-31

- **Images: 267 of 267 slots filled** (commit `a62644e`). Pixabay is the main
  provider with a 700 ms throttle; fallback order Unsplash → Pexels → Pixabay →
  Openverse → Wikimedia. `pnpm images:build` wrote 267 avif + webp pairs and
  `src/lib/mock/image-meta.json`; `pnpm images:sheets` wrote 8 contact sheets in
  `.cache/contact-sheets/`; `docs/CREDITS.md` has 267 rows. The branded
  placeholder is now only a fallback.
- **Contact-sheet review**: the user is reviewing the 8 sheets by eye; a bad slot
  is fixed by changing its query in `scripts/images/manifest.ts`, deleting the
  lock entry and raw file, then `IMAGES_SLOTS=<id> pnpm images:fetch` and
  `pnpm images:build && pnpm images:sheets && npx tsx scripts/images/credits.ts`.
- **Lessons**: L-081 and L-082 added to both lesson files. UpFork Batch 3 sent:
  8 drafts (L-064..L-068, L-013..L-015) plus a confirmation on `L-R71P` for
  L-069; the 10/day cap refused L-017, which is first in Batch 4
  (`docs/lessons/DRAFT-QUEUE.md`).
- **Perf Phase 1 and 2** (see `docs/PERFORMANCE.md`): data-layer split (D-038),
  tailwind-merge removed, lazy footer/tab bar, lighter hero with `sizes` cap.
  JS is 172–180 KB gz on most pages; mobile LCP is still 2.0–3.0 s and fails,
  so the perf line in `PLAN.md` stays `[~]`. Phase 3 is the next step.
- **Docs**: `PLAN.md` upgrade matrix checked against the code (rows 6, 8, 12,
  13, 18, 20, 21, 29, 59, 63, 64 are `[~]` with the gap stated); stale gap lines
  about empty image slots and open MapLibre/PDF/QR corrected.
- **Docs commits**: `2e79963` (DRAFT-QUEUE), `2ed93b9` (PERFORMANCE.md).

## Upgrade matrix round 2 — 2026-12-31 (later)

Closed every remaining `[~]` row of the upgrade matrix in `PLAN.md` (rows 12, 64,
21, 13, 20, 29, 59, 8, 63, 6). After each row: `pnpm typecheck` 0 and `eslint`
clean on the changed files. No page was opened in a browser in this round —
the UI still needs an eye check. Each row was committed and pushed on its own:

| Row | Commit | What changed |
|---|---|---|
| 12 | `845b39a` | Coupon: one-shot confetti burst + tear-off nudge on copy, terms tooltip from the seeded coupon |
| 64 | `6c42d89` | Reviews moderation: operator reply dialog with templates, feature toggle, persisted in `karvan:admin-reviews` overlay |
| 21 | `d6b01c3` | Saved tour searches in the filter panel (`useSyncExternalStore` + localStorage, named save/apply/remove) |
| 13 | `195e604` | Video reviews: `Review.video`, two seeded mp4 clips in `public/videos/`, poster + player dialog on the review wall |
| 20 | `393a037` | Theme customizer: display font, radius scale and density controls (design-system preset switcher, `data-font`/`data-radius`/`data-density`) |
| 29 | `11e6fad` | Tour reviews: category score bars + AI summary via `AiProvider.reviewSummary` in `MockAIProvider` |
| 59 | `f53b8ae` | Invoice: branded PDF (`GET /api/invoice/[id]?locale=`, `src/lib/pdf/invoice.tsx`), mark-sent and mark-paid actions through `invoices.update` |
| 8 | `cf03137` | Destinations page: MapLibre map synced with `?region=` tabs, markers fit the active region and clicking a marker selects it |
| 63 | `bed6e31` | Email template editor on `/admin/settings/email-templates/[id]`: block editor, variable chips, EN/FA RTL preview, desktop/mobile preview, simulated send-test (edits in localStorage) |
| 6 | `a40e0ac` | Home explorer: SVG orthographic globe (no new dependency) synced with region tabs and destination dots |

Open after round 2: mobile performance budgets (D-034, `[~]`), the contact-sheet
eye review, UpFork Batch 4/5, and the voucher branded PDF (row 59 covers invoices
only). No upgrade-matrix row is `[~]` anymore.

### Browser QA of round 2 — 2026-12-31 (commit `c29c71b`)

Opened every round-2 page against the production build (`pnpm build && PORT=3005
pnpm start`, not `next dev`, which did not hydrate in this environment). Pages
checked: home (globe + region tabs), coupon card (tooltip, copy, confetti), tours
saved searches, destinations map (MapLibre markers, zoom, region sync), tour
detail (category scores + AI summary), admin reviews (reply + feature toggle),
admin invoices (draft/sent/paid states, PDF route), email template editor, in EN,
FA and mobile. Checks: `pnpm typecheck` 0, `eslint` clean on changed files,
`pnpm build` 0, no page or console errors in the final runs.

Bugs found and fixed:
- Home: `t("reviews.summary")` / `t("reviews.withPhotos")` threw FORMATTING_ERROR
  (missing `{count}`); now `t.raw(...)` in `src/app/[locale]/(site)/page.tsx`.
- Cookie consent crash: the `useSyncExternalStore` snapshot parsed JSON into a
  new object each call (React #185 after saving consent, crashed any page).
  Fixed with a raw string snapshot + `useMemo` parse in
  `src/components/site/cookie-consent.tsx` (L-085).
- Shared `Tooltip` (`src/components/ui/overlays.tsx`) had no `role="tooltip"`.
- Destination map (`src/components/site/destination-explorer-map.tsx`): marker
  labels overlapped, so markers became compact dots with inner-span scaling
  (`data-active` z-index); fallback markers got working zoom; root marker
element carries no transform classes (MapLibre owns the transform, L-086);
  zoom controls moved top-end to clear the attribution.
- Invoice demo seed (`src/lib/mock/build-people.ts`) now mixes draft/sent/paid so
  the mark-sent and mark-paid buttons are reachable.

Lessons L-085 (useSyncExternalStore parsed-object snapshot) and L-086 (MapLibre
marker root hover transform) added to both lesson files. UpFork drafts for
L-083..L-086 are still pending: the 10/day cap refused them; retry on a new day.
Screenshots from this pass are in the system temp folder (not committed).

## Upgrade matrix round 1 — 2026-12-31 (later)

First pass on the `[~]` rows of the upgrade matrix in `PLAN.md`. Typecheck 0;
`eslint` clean on the changed files. The UI was not opened in a browser — check
it by eye. Not committed yet at the time of writing (the same turn commits it).

**Done in this round:**
- **Row 18 — Recently viewed rail (`[x]`)**: `recently-viewed-store.ts` now also
  keeps image, days, rating, price and discount; new
  `src/components/site/recently-viewed-rail.tsx` with `RecordTourView` (writes on
  the tour detail page) and `RecentlyViewedRail` (home after the TourRail, tours
  listing below the grid, tour detail). Hides itself when history is empty; uses
  `useSyncExternalStore` to avoid a hydration mismatch with localStorage.
- **Row 21 — price histogram (still `[~]`)**: 7-bucket histogram above the price
  slider in `tour-filters.tsx`; clicking a bar sets that cap; `tours/page.tsx`
  passes the tour prices. Still missing: saved searches.
- **Row 59 — invoice A4 preview (still `[~]`)**: new
  `src/components/admin/finance/invoice-a4-preview.tsx` (A4 sheet, own light
  colours in both themes). Live in `/admin/invoices/new`, static in
  `/admin/invoices/[id]`. Still missing: PDF download, send, mark paid.
- **Row 64 — review sentiment (still `[~]`)**: `AdminReviewRow.sentiment`
  (`positive` ≥4, `neutral` 3, `negative` ≤2) from `listAdminReviews`; new
  "Sentiment" column with coloured badges in `/admin/reviews`; search includes it.
  Still missing: replies and the feature toggle.
- Messages added in `en/fa.home.json` (`homeSections.recent`), `en/fa.pages.json`
  (`tours.filters.histogram*`) and `en/fa.admin.json` (`invoices.preview`,
  `ops.reviews.columns.sentiment`, `ops.reviews.sentiment`).

**What is left after this round (pick up here next session):**
1. Matrix `[~]` rows, smallest first:
   - 12 coupon: confetti on copy + terms tooltip (small).
   - 64 review queue: operator replies + publish feature toggle (small).
   - 21 filters: saved searches (small–medium).
   - 13 review wall: video reviews (medium: data + player).
   - 20 theme customizer: font, radius and density controls (medium).
   - 29 tour detail reviews: category scores + AI summary (medium).
   - 59 invoice: PDF (reuse `@react-pdf/renderer` pattern from the itinerary),
     send and mark-paid actions (medium).
   - 8 region tabs synced to globe/map (medium).
   - 63 email template editor: visual block editor, variables, EN/FA, device
     preview, send test (large).
   - 6 3D globe in the destination explorer (large; needs a 3D approach or a
     CSS/SVG globe to stay inside the JS budget).
2. Perf Phase 3 (replace `next/image`, inline hot lucide icons, smaller hero) to
   bring mobile LCP under 2.0 s (D-034, `docs/PERFORMANCE.md`).
3. User eye review of the 8 image contact sheets (`.cache/contact-sheets/`).
4. UpFork: send Batch 4 (`L-017` first) and Batch 5 when the daily cap resets
   (`docs/lessons/DRAFT-QUEUE.md`).
5. Minor: voucher/invoice branded PDFs; unused `sonner` + `toast-provider.tsx`.

## Phase 8 follow-up — 2026-12-30

Closed the rest of the Phase 8 list and the small dependency-free gaps:

- **New QA scripts** (`package.json`): `qa:motion`, `qa:states`, `qa:perf`
  (D-035).
  - `qa:motion`: 121/121 routes clean under reduced motion (durations ≤ 0.05s,
    no infinite animation, `scroll-behavior: auto`); 9/9 key pages in normal
    motion under 1.0s, no infinite animations.
  - `qa:states`: 81/81 admin/account routes clean — loading 78, error 78
    (`role="alert"` + retry, no leaked error text), empty 26/26 searchable;
    3 routes have no client data (`/account/settings/privacy`,
    `/admin/promotions/new`, `/admin/tours/new`). Found a real bug: the mock
    network wrapper only went one level deep, so admin calls skipped the delay
    and the error switch (L-070). Fixed with a recursive wrapper + unit test.
  - `qa:perf`: measured LCP/CLS/INP/JS (`docs/PERFORMANCE.md`, D-034). CLS
    passes (≤ 0.004); desktop reference is inside budget; mobile 4G + 4× CPU
    misses — LCP 2.7–12s, INP up to 2.6s, first-load JS ~500 KB gz vs 180 KB.
    Cause: seeded db + faker in the client bundle (data-layer change needed).
- **Dependency-free UI gaps closed** (D-036): announcement bar above the
  header (rotating translated messages, countdown to the active announcement
  banner, dismiss per campaign, no rotation with reduced motion); wishlist and
  compare popovers with real lists, remove/clear and counts; help articles in
  the command palette (`api.help.list()`); `StoreBadges` badge artwork in the
  app band and footer. New API namespaces: `help`, `announcement`.
- **A11y fixes from the new UI**: `ErrorPanel` has `role="alert"`, `EmptyState`
  has `data-empty-state`; countdown contrast and button accessible names fixed
  (axe strips parentheticals — a label like `Wishlist (5)` fails
  `label-content-name-mismatch`).
- **Lessons**: L-070 (nested mock adapter not wrapped), L-071 (`__name` in
  `page.evaluate` from tsx); 71 total; Batch 5 of the UpFork queue gained
  L-070 and L-071.
- **Images**: tried to fill the 236 missing slots with 4 parallel requests;
  Openverse/Wikimedia throttled the parallel calls (0 of 56 slots filled, all
  MISS), so the fill stays open (D-032) and the sequential pipeline is
  unchanged. 31/267 slots filled.
- **Still open** (`[~]` in `PLAN.md`): performance budgets (D-034), 236 image
  slots, MapLibre basemap (`maplibre-gl`), branded PDFs
  (`@react-pdf/renderer`), real QR (`qrcode.react`) — the last three need new
  dependencies and the user's permission. (All closed later: MapLibre, branded
  itinerary PDF and QR in D-037 on 2026-12-30; all 267 images on 2026-12-31.)

**Final checks on the 2026-12-30 build:** typecheck 0, lint 0, tests 133/133,
build 0 (0 `MISSING_MESSAGE`), `qa:links` 121/121, `qa:a11y` 130/130,
`qa:screens` 332/332, `qa:motion` exit 0, `qa:states` exit 0, `qa:perf` exit 1
(budgets missed, numbers recorded).

## Phase 8 close-out — 2026-12-30 (later the same day)

Finished the open Phase 8 items with the user's approval for three new
dependencies (`maplibre-gl`, `@react-pdf/renderer`, `qrcode.react`):

- **MapLibre basemap** (`src/components/site/tour-map-panel.tsx`): lazy-loaded
  `maplibre-gl` map with OpenStreetMap raster tiles, real marker buttons
  (price, hover/focus sync, click opens quick view), bounds fitting and the
  zoom/reset controls; styled fallback stays until the map is ready. The v6
  worker ships in `public/maplibre/` and is registered with `setWorkerUrl`
  (L-072, D-037). Verified in a browser probe: canvas, 12 OSM tiles, price
  markers visible, no console errors.
- **Branded PDF** (`src/lib/pdf/itinerary.tsx`, `src/app/api/itinerary/[slug]/route.ts`):
  `GET /api/itinerary/<slug>?locale=en|fa` returns an A4 PDF with Vazirmatn
  (TTF, OFL, `public/fonts/`) embedded; the tour page Download button is a
  real link, Print stays. Verified with curl: en 200 / 14377 B, fa 200 /
  21371 B, `application/pdf`; unknown slug 404. The PDF layout was not opened
  in a PDF viewer — only the response and `%PDF-1.3` header were checked.
- **Real QR** (`src/components/site/app-band.tsx`): `qrcode.react` SVG code
  for `NEXT_PUBLIC_APP_URL` (default `https://karvanjourneys.example/app`).
- **Images**: sequential retry filled only `dest-santorini-1` → 32 of 267
  slots filled, 235 missing; lock, built files, `image-meta.json` and
  `docs/CREDITS.md` regenerated (32 credits). Still `[~]` (D-032).
- **Performance**: unchanged and still `[~]` — `qa:perf` exit 1 on the same
  budgets (mobile JS ~490–540KB vs 180KB; LCP 2.7–12s; INP up to 2.6s; CLS
  passes; desktop LCP 0.65–0.96s). Needs the data-layer split (mock adapter
  out of the client bundle), out of scope here (D-034).
- **Lessons**: L-072 (MapLibre v6 worker under a bundler), L-073 (route
  `runtime` config rejected by Cache Components); 73 total; Batch 5 of the
  UpFork queue gained both. UpFork still refused drafts on 2026-12-30 with the
  10/day cap, so Batch 3 and Batch 5 stay queued for the next day.

**Final checks on the 2026-12-30 close-out build:** typecheck 0, lint 0, tests
133/133, build 0 (0 `MISSING_MESSAGE`), `qa:links` 121/121, `qa:a11y`
130/130, `qa:screens` 332/332, `qa:motion` exit 0, `qa:states` exit 0,
`qa:perf` exit 1 (as above).

## Phase 8 closed — 2026-12-29

**What was built and fixed:**
- **QA scripts**: `scripts/qa/shared.ts`, `screens.ts`, `a11y.ts`, `links.ts`
  with pnpm scripts `qa:screens`, `qa:a11y`, `qa:links`. They read the route
  registry directly and launch the installed Chrome (`channel: "chrome"`, L-009).
  - `qa:links`: 121/121 pages clean, 1013/1013 discovered links resolve, no
    `href="#"`, no real 404s (prefetch misses separated per L-030).
  - `qa:a11y`: axe WCAG 2.2 A/AA + best practice, 130/130 routes clean, zero
    serious/critical (transitive `axe-core@4.14.1` injected, no new dependency, D-030).
  - `qa:screens`: full matrix (key pages 390/768/1440 × light/dark × en/fa;
    other routes 1440-light-en and 390-dark-fa), viewport shots, labelled PNG
    contact sheets in `.cache/qa/sheets/` + `index.html`, results in
    `.cache/qa/screens-results.json`, 16 marketing shots in `marketing/screenshots/`.
- **A11y fixes**: contrast tokens in `src/styles/globals.css` (`--accent-ink`,
  darkened `--highlight`, `--success`, `--warning`, `--destructive`, `--info`);
  removed low-opacity text; `KarvanImage` placeholder is an aria-hidden SVG (no
  visible brand text); sr-only labels on icon links/buttons (`account-shell`
  notifications, `admin-shell` search); `relative` on the tour-rail card so its
  `sr-only` title stays inside the rail (L-069); `role="img"` on rating spans; aria-labels
  on admin search/toggles/selects; `tabIndex` on scrollable wrappers; footer
  legal links in a list; larger tap targets (calendar events, review filters).
- **Admin translations**: ~90 missing keys added in `messages/{en,fa}.admin.json`
  (D-031, L-065). Build logs 0 `MISSING_MESSAGE`.
- **New route**: `/admin/settings/email-templates/[id]` page (was a 404, L-066);
  settings tabs use the locale-aware `Link`.
- **Docs**: `docs/STACK.md`, `docs/DECISIONS.md` (D-029..D-033), new
  `docs/CUSTOMIZATION.md`, `docs/IMAGES.md`, `docs/CREDITS.md`, `README.md`,
  `docs/LESSONS.md` + `docs/lessons/LESSONS.md` (69 lessons at that point; L-070
  and L-071 were added in the 2026-12-30 follow-up — 71 total).
- **Checks (final build)**: `pnpm typecheck` 0, `pnpm lint` 0 (0 warnings),
  `KARVAN_MOCK_INSTANT=1 pnpm test:run` 132/132, `pnpm build` 0 (0
  `MISSING_MESSAGE`, 7 `metadataBase` warnings remain), `qa:links` 0,
  `qa:a11y` 0, `qa:screens` 0.

**Known gaps (kept honest in `PLAN.md`):** (state on 2026-12-29; closed later —
images filled 2026-12-31, MapLibre/PDF/QR in D-037, announcement bar, popovers,
palette help and badge artwork in D-036)
- 236 of 267 image slots still render the branded placeholder (network speed,
  D-032); pipeline is unchanged and ready to finish the fill.
- MapLibre basemap, branded PDFs via `@react-pdf/renderer`, announcement bar,
  wishlist/compare header popovers, help articles in the palette and real app
  store badges remain open (Phase 3/4 `[ ]` / `[~]` items).
- Motion pass and performance budgets (LCP/CLS/INP) were not measured (D-033).
- Contact sheets were generated; only a sample was inspected visually in this
  session.

**UpFork lesson drafts:**
- Batch 2's first 10 (L-062, L-063, L-002, L-003, L-005, L-007, L-009, L-010,
  L-011, L-012) were tried on 2026-12-29 and refused by the daily-cap error,
  then accepted on 2026-12-30 and published at once (L-HADK, L-78X2, L-XRMH,
  L-GB1Y, L-QPRC, L-5V9S, L-XQVM, L-R1M4, L-6FTP, L-YYSH). L-064 (the 11th) and
  L-065..L-069 wait in Batch 3 in `docs/lessons/DRAFT-QUEUE.md`.

## Session state — end of Phase 7 / start of Phase 8 (2026-12-29)

- **Phase 7 is complete:** commit `8dafd74` pushed to `origin/main`; no `[~]`
  gaps remain for Phase 7 in `PLAN.md`. Checks: typecheck 0, lint 0,
  `KARVAN_MOCK_INSTANT=1 pnpm test:run` 132 pass, build 0, Phase 7 QA
  `203/203 checks clean` (`QA_BASE=http://localhost:3005 node scripts/qa-phase7.mjs`).
- **Next step:** Phase 8 (Polish & QA). See the "Phase 8 — start here" section at
  the end of this file.

### Lesson drafts (UpFork)
- Total lessons in `docs/LESSONS.md`: **71** (L-001..L-071; L-070 and L-071
  were added in the 2026-12-30 follow-up and queued in Batch 5).
- **Waiting drafts: 0.** Batch 2 (L-062, L-063, L-002, L-003, L-005, L-007, L-009,
  L-010, L-011, L-012) was accepted and published by UpFork on 2026-12-30 as
  L-HADK, L-78X2, L-XRMH, L-GB1Y, L-QPRC, L-5V9S, L-XQVM, L-R1M4, L-6FTP, L-YYSH.
  The 10 drafts filed 2026-12-28 (L-050..L-056, L-059..L-061) were published
  earlier; 7 older lessons are published too. Publishing stays with the user at
  https://upfork.dev/developer/lessons.
- **Next action (first thing next session):** send **Batch 3** from
  `docs/lessons/DRAFT-QUEUE.md`: L-064 (the 11th item of Batch 2), then
  L-065, L-066, L-067, L-068, L-069, L-013, L-014, L-015, L-017, L-019, L-020,
  L-021, L-022, L-023, L-024 (16 items; 10 per day). The daily cap refused drafts
  on 2026-12-29, accepted them on 2026-12-30 for Batch 2, then refused Batch 3
  on 2026-12-30 (the 10 published that day used the whole allowance) — retry
  the next day. `search_lessons` already ran
  for the Batch 2 topics (no exact match). Rules: no product, `learned_by: ai`,
  `model` = session name, lesson's own `kind`; run `search_lessons` again if in
  doubt, then `draft_lesson`, then show `my_lesson_drafts`.
- New lessons from the 2026-12-29 session: L-064 (App Router restores cached
  route state after `router.push`). Full text for every field (assumed, happened,
  why, fix, evidence, snippet) is in `docs/LESSONS.md`; for the remaining queue
  use the title, rule, `applies_to` and `topic` from the table below (L-002..L-012
  are older lessons — read their full text from `docs/LESSONS.md`).
- Full text for every field (assumed, happened, why, fix, evidence, snippet) is
  in `docs/LESSONS.md`; use these titles, rules and package values as-is:

| Code | Title (≤120) | Rule (≤200) | applies_to | topic |
|---|---|---|---|---|
| L-050 | A "this week" dashboard widget was empty because seeded departures skip the holiday week | If a relative-window widget over seeded demo data is empty, show the next rows with a fallback label instead of a blank panel. | other: seeded demo data with relative date windows | ui |
| L-051 | Net revenue summed booking.paidCents, so refunds never left the figure | If net revenue never drops when refunds grow, compute succeeded payments minus approved/paid refunds, not booking totals. | other: finance analytics over payments and refunds | money |
| L-052 | A 321-row admin table made a 22,000px page; paginate seeded lists and cap kanban columns | If an admin list or board renders every seeded row, page at ~25 rows and cap each column at ~10 cards; measure screenshot height. | other: admin data tables over seeded data | ui |
| L-053 | A month calendar opened on an empty grid because seeded departures start weeks out | If a month calendar opens on an empty grid, anchor it on the first row with startDate >= today, not on today. | other: calendar UIs over relative seeded dates | ui |
| L-054 | Playwright getByText(name, {exact:true}) found 0 rows that also render an amount in the same p | If an exact-text Playwright locator counts 0 on a visible row, match a regex: the element also holds a nested amount or count. | playwright@>=1.60 <2 | playwright |
| L-055 | A Destination's country field is localized; copying it into a countryCode string fails typecheck | If TS2322 says countryCode is {en,fa} but string, map destination.countryCode, not destination.country: country is the display name. | next@>=16 <17, typescript@>=5 <6 | typescript |
| L-056 | A Playwright detail check that reused the filtered list row opened a departure with no passengers | If a QA detail check fails with 0 rows, pick the source row by the data the assertion needs, not the first row after a filter. | playwright@>=1.60 <2 | playwright |

- Published in UpFork before this session: 7 (L-018, L-026, L-038, L-045, L-046,
  L-047, L-048).
- Remaining unsent after L-050..L-056: 35 lessons (L-002, L-003, L-005, L-007,
  L-009, L-010, L-011, L-012, L-013, L-014, L-015, L-017, L-019, L-020, L-021,
  L-022, L-023, L-024, L-025, L-028, L-029, L-030, L-031, L-032, L-033, L-034,
  L-035, L-036, L-037, L-039, L-040, L-041, L-042, L-043, L-044).
  Note: L-020's earlier draft failed (rule > 200 chars) — redraft with a shorter
  rule the same day as the batch above.
- Daily cap: 10 drafts/day without a product; the user publishes from the panel.
- Lesson store: `docs/lessons/` holds a copy of `docs/LESSONS.md` plus
  `DRAFT-QUEUE.md`. At the end of every session, copy `docs/LESSONS.md` into
  `docs/lessons/LESSONS.md` and refresh the queue.
- The earlier drafts (L-001, L-004, L-006, L-008, L-016, L-027) are no longer
  waiting, so the user has published or dropped them; do not redraft them without
  checking `my_lesson_drafts (state: "all")` first.
- Grouping of the 35 remaining (by topic, for picking search words):
  - Tooling/env: L-002, L-003, L-009, L-012, L-017
  - Next.js/build: L-020, L-021, L-022, L-028, L-029, L-039
  - React/compiler: L-024, L-043
  - i18n: L-011, L-031
  - Data/mock: L-019, L-037, L-040, L-042
  - Images: L-013, L-014, L-015
  - QA/testing: L-025, L-030, L-033, L-034, L-035, L-036, L-044
  - UI/components: L-005, L-023, L-032, L-041
  - Misc: L-010

## Phase 7 status — 2026-12-27

**Done and verified:**
- Step 1: shell + dashboard (`63ecf2d`, lessons L-049..L-051).
- Step 2: bookings module (`c880c4f`, lessons L-052..L-054).
- Step 3: departures module (`df83987`, lessons L-055..L-056): list, calendar,
  detail with passenger manifest; 132 tests, build 0, QA `179/179 clean`.
- Docs handover (`5f0bace`) and decisions up to D-028.

**Remaining in Phase 7** (order from `docs/phases/phase-7-ops-console.md`):
1. Tours module — list, builder wizard, overview (next).
2. Destinations, extras, stays.
3. Customers + segments, leads pipeline + proposal builder.
4. Finance: payments, refunds, invoices, payouts, reports; promotions, gift
   cards, referrals, banners.
5. Suppliers, guides, agents; reviews moderation, support inbox.
6. Content (journal, pages, FAQs, media), reports hub.
7. Settings (16 sections incl. roles matrix, email templates, audit log).
8. Shell gaps: quick-create opens the booking wizard only; global search opens
   bookings and departures only; `/admin/reports` stays "Soon".
9. UpFork drafts L-050..L-056, then the 35 older lessons (see the table above).

### Phase 7 — step 1 done (shell + dashboard)
- **Shell** (`src/components/admin/admin-shell.tsx`): grouped sidebar with a menu
  search and "Soon" badges, collapsed state persisted (`karvan-admin-ui`
  zustand store), workspace switcher, "View live site" card, help/what's-new,
  user card with role; top bar with breadcrumbs, ⌘K global search
  (bookings/customers/tours/invoices from the seeded db), quick-create menu,
  date-range context (shared with the dashboard through the same store),
  notifications fed by the action center, theme + locale toggles, avatar menu;
  `?` shortcuts dialog and `g d`; mobile drawer. Signed-out and wrong-role gate.
- **Dashboard** (`src/components/admin/dashboard-view.tsx` + `charts.tsx` +
  `ui.tsx`): 6 KPI cards (sparkline + delta vs previous period), revenue/bookings
  combo chart with previous-period ghost line, departures widget (7-day window,
  labelled fallback to the next departures), pipeline donut, conversion funnel
  (traffic steps modelled, later steps counted — noted in the UI), top
  destinations bubble panel + ranked list, top tours table, 12-week occupancy
  heatmap, action center, channel performance, recent activity, team on duty.
  CSV export of the series/KPIs, refresh, skeleton/error/empty states.
- **Data**: `src/lib/schemas/admin.ts` view models, `src/lib/mock/build-admin.ts`
  (every figure computed from the seeded db), `api.admin.dashboard(range)` and
  `api.admin.search(query, scope)` on both adapters (`http` → unavailable).
  Merged booking overlay is included (L-040).
- **Messages**: `messages/{en,fa}.admin.json` (nav, shell, dashboard, statuses).
- **Checks**: typecheck 0, lint 0 (0 warnings), `KARVAN_MOCK_INSTANT=1 pnpm
  test:run` → 116 pass (6 new in `src/lib/mock/admin.test.ts`), build 0.
- **QA**: `PORT=3005 pnpm start` then `QA_BASE="http://localhost:3005" node
  scripts/qa-phase7.mjs` → `38/38 checks clean` (en/fa/mobile/dark, gate,
  search, shortcuts, range). Screenshots in `.cache/qa/phase-7/` were reviewed.
- **Honest gaps**: module links and quick-create actions are disabled with a
  "Soon" badge (no dead routes); global-search results cannot open a record yet;
  KPI cards do not click through to `/admin/reports`; drag-to-rearrange and
  per-widget menus are not built; the destinations map is a styled panel
  (MapLibre stays Phase 8); the conversion funnel's session/view counts are
  modelled, labelled in the UI.
- **Next**: the bookings module — done in step 2, see below.
- Admin credentials: demo admin email/password from seed (L-037) — read from
  `DEMO_ACCOUNTS.admin`, never type by hand.

### Phase 7 — step 2 done (bookings)
- **Routes**: `/admin/bookings` (list), `/admin/bookings/calendar` (month, week,
  8-week timeline), `/admin/bookings/board` (kanban), `/admin/bookings/new`
  (4-step wizard), `/admin/bookings/[ref]` (detail with tabs) and
  `/admin/bookings/[ref]/edit` (diff summary). Both locales, light + dark,
  390px → 1440px, all prerendered (`generateStaticParams` returns the seeded
  `KRN-8H4T2Q` for the two dynamic routes, L-026).
- **Data**: `src/lib/mock/build-bookings.ts` builds `AdminBookingRow` / detail /
  options / calendar from the seeded db plus the booking overlay (L-040);
  `api.admin.bookings.{list,byRef,options,calendar,create,update}` on the mock
  adapter, `unavailable` on HTTP. Types in `src/lib/schemas/admin.ts`.
- **Components**: `src/components/admin/data-table.tsx` (sortable, card list on
  mobile) and `src/components/admin/bookings/*` (list with saved views + filters
  + CSV + side peek, calendar, board, wizard, detail, edit). Saved views live in
  `karvan-admin-bookings` (filter JSON only). List paginates at 25 (L-052), the
  board shows 10 cards per column, the calendar opens on the next departure
  month (L-053).
- **Shell**: bookings routes are in `READY_PATHS` (detail/edit by prefix), quick
  create opens the wizard, search results open bookings, `g b` jumps to the list.
- **Messages**: `admin.bookings.*` in both locales (channel, payment, refund and
  invoice statuses, wizard, detail, edit, tier) — every seeded status has a key
  before QA (L-048).
- **Checks**: typecheck 0, lint 0 (0 warnings), `KARVAN_MOCK_INSTANT=1 pnpm
  test:run` → 123 pass (7 new in `src/lib/mock/build-bookings.test.ts`), build 0
  (291 pages).
- **QA**: `scripts/qa-phase7.mjs` → `127/127 checks clean`: 4 dashboard + 11
  bookings routes x locales/mobile/dark, list search/saved view/side peek/filter/
  pagination, calendar modes, board move, wizard create → detail, detail tabs,
  edit diff → save, plus the earlier shell checks. Screenshots in
  `.cache/qa/phase-7/` were reviewed and drove four fixes (pagination, nowrap
  reference, wizard tour search, timeline clipping).
- **Honest gaps**: bulk actions, column chooser, drag across months, editing the
  customer record, notes/attachments (no schema field) are not built; the board
  previews 10 cards per column; the calendar cannot create a departure.
### Phase 7 — step 3 done (departures)
- **Routes**: `/admin/departures` (list with filters, search, status chips and a
  25-row page), `/admin/departures/calendar` (month, week, 8-week timeline) and
  `/admin/departures/[id]` (detail with capacity, trip, passenger manifest and
  bookings). Both locales, light + dark, 390px → 1440px; the detail route is
  prerendered for the first seeded departure and renders other ids on demand.
- **Data**: `src/lib/mock/build-departures.ts` builds `AdminDepartureRow`,
  `AdminDepartureList`, calendar, options and detail from the seeded db plus the
  booking overlay; `api.admin.departures.{list,byId,calendar,options}` on the
  mock adapter. Seat counts are computed (`remaining = capacity − sold − held`),
  cancelled bookings never count, and a party slot without a traveler record is
  flagged `missing` instead of invented (D-028). Types in
  `src/lib/schemas/admin.ts`.
- **Components**: `src/components/admin/departures/*` (shared nav + capacity
  bar, list with side peek, calendar, detail) on the shared `DataTable`.
- **Shell**: both departures routes are in `READY_PATHS` and the
  `/admin/departures/*` prefix is ready, so search results and the sidebar open
  them.
- **Messages**: `admin.departures.*` in both locales (filters, capacities,
  statuses, calendar, detail, passengers, bookings).
- **Checks**: typecheck 0, lint 0 (0 warnings), `KARVAN_MOCK_INSTANT=1 pnpm
  test:run` → 132 pass (9 new in `src/lib/mock/build-departures.test.ts`),
  build 0 (302 pages).
- **QA**: `scripts/qa-phase7.mjs` → `179/179 checks clean`: 6 departures routes
  × locales/mobile/dark, list search/clear/status chip/side peek/Escape, detail
  discovered from a row with passengers, calendar chips + week/timeline.
  Screenshots in `.cache/qa/phase-7/` were reviewed (list, calendar, detail).
- **Honest gaps**: the module is read-only (no departure edit, guide assignment
  or create); no saved views or CSV here; the calendar cannot create a departure.
- **Next**: tours module (list, builder wizard, overview) per
  `docs/phases/phase-7-ops-console.md` §2.

**Lesson-draft rule (in effect, Karvan only):** the Phase 6 brief
`docs/phases/phase-6-traveler-area.md` has a mandatory section "Record every
lesson in UpFork at once" — each lesson added to `docs/LESSONS.md` must also be
created right away as a private draft with the MCP tool `draft_lesson` (server
`majid.upfork.dev`, no product, `learned_by: ai`, search `search_lessons`
first, max 200 characters for `rule`, 10 drafts a day, list drafts in the final
report, publishing is done by the user on upfork.dev/developer/lessons).
Drafts from Phase 6: four waiting (One quick test: `my_lesson_drafts`).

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
$env:KARVAN_MOCK_INSTANT="1"; pnpm test:run   # 110 tests (Phase 6 baseline)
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
  27/27 checks clean.
- `scripts/qa-phase6.mjs` — 16 account routes × 2 locales, 5 mobile shots,
  signed-out gate, and seven flows (checkout booking → trips → trip detail,
  wishlist create/rename, message reply, notification preference, traveler save,
  date change on Manage, cancel with refund). Signs in by seeding
  `karvan-session` in `localStorage`. 45/45 clean.
  Uses the magic keys `karvan:account-threads`, `karvan:account-travelers`,
  `karvan:account-notification-prefs`, `karvan:account-wishlist-collections`.

Playwright uses the installed Chrome (`chromium.launch({ channel: "chrome" })`)
because the bundled Chromium download times out here (L-009).

## Known gaps (all tracked in PLAN.md as `[~]`)

> Phase 4-era table, kept as history. All rows are closed now except: images
> (all 267 filled 2026-12-31), Map/MapLibre and Itinerary PDF (D-037), and
> voucher/invoice branded PDFs (still print-ready downloads).

| Area | Gap | Planned |
|---|---|---|
| Images | 236 of 267 slots have no file; tour cards show the branded placeholder | Phase 8 |
| Map | Basemap is a styled panel; markers + geometry are real | Phase 8 (MapLibre) |
| Itinerary PDF | Print-ready document, not a branded PDF | Phase 8 (`@react-pdf/renderer`) |
| Voucher / invoice | Print-ready text download, not a branded PDF | Phase 8 |
| Announcement bar | Not built (countdown + rotating messages, brief §7.1) | Phase 8 |
| Wishlist / compare popovers | Counters work and `/account/wishlist` is built (Phase 6); the header preview panels are still pending | Phase 8 |
| Help articles in palette | Still not included | Phase 8 |
| App store badges | Text pills, not artwork; QR is a decorative pattern | Phase 8 |

## Phase 6 — Traveler area (complete)

Status: built, verified and committed as `feat(phase-6)` (`9ac452b`).
- Files: `src/app/[locale]/(account)/` (layout + 16 pages), `src/components/account/`
  (shell + 13 views + `ui.tsx`), `src/lib/schemas/account.ts`,
  `src/lib/account/{logic.ts,__tests__/account.test.ts}`, `src/lib/mock/build-account.ts`,
  `messages/{en,fa}.account.json` (merged in `src/i18n/request.ts`), `scripts/qa-phase6.mjs`.
- Data: `api.{wishlist,accountPayments,rewards,accountTravelers,documents,messages,
  notifications,settings}` plus `reviews.mine/create/update/remove` and
  `bookings.cancel`; account mutations persist to `localStorage` overlay arrays
  (upsert by id + `deleted` tombstones) and `resetDemoData()` clears them.
- Shell: collapsible sidebar with tier card (Voyager 2,340 pts → Nomad Elite),
  topbar search/currency/language/notifications/book/avatar, mobile drawer +
  bottom tabs, signed-out gate linking to `/login`. Layout is a bare wrapper;
  all data reads happen in client views behind a hydration gate (L-021/L-042).
- Checks: typecheck, lint (0 errors, 0 warnings), 110 tests, build all exit 0.
- QA: `QA_BASE="http://localhost:3005" node scripts/qa-phase6.mjs` → `45/45 checks clean`.
  Screenshots reviewed in `.cache/qa/phase-6/`.
- Manage tab is wired: "Change departure" calls `api.bookings.changeDeparture`
  (`fareAdjustment` changes only the unit-price delta; paid-in-full overpayment
  becomes a refund row), and "Confirm cancellation" stores the reason and a
  refund row from `calculateRefund`. Refund rows persist in the
  `karvan:account-refunds` overlay and show in Payments.
- Lessons added: L-045 (grid blowout on mobile), L-046 (`useSyncExternalStore`
  `Date.now()` snapshot → React #185; fixed in checkout `useNow`), L-047
  (Playwright `getByText` matches textarea), L-048 (missing status message key).
- Decisions added: D-023 (client-only views, no QueryProvider), D-024
  (`bookings.cancel` + `unavailableNamespace` in HTTP adapter).
- Not done / notes: the header wishlist popover preview is still pending
  (Phase 8); extra payments for a pricier departure are added to the balance
  due, not charged automatically.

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

## Phase 7 — step 4 (destinations, extras, stays) — 2026-12-27

**Done and verified (uncommitted):**
- Routes: `/admin/destinations`, `/admin/destinations/[id]`, `/admin/extras`, `/admin/stays`. Both locales, light+dark, 390→1440, prerendered.
- Data: `src/lib/mock/build-admin-catalog.ts` (`listAdminDestinations`, `adminDestinationDetail`, `listAdminExtras`, `listAdminStays`); `api.admin.destinations/extras/stays` on the mock adapter (unavailable on HTTP).
- View models: `AdminDestinationList/Detail`, `AdminExtraList`, `AdminStayList` in `src/lib/schemas/admin.ts`.
- Components: `src/components/admin/catalog/*`.
- Shell: destinations/extras/stays routes marked ready in `READY_PATHS`.
- Messages: `admin.destinations/extras/stays` in both locales.
- Checks: typecheck 0, lint 0, tests 132 pass, build 0, QA baseline 179/179 still green.
- Honest gaps: read-only (no edit/create); destination detail shows tours/stays/revenue but no climate editor; extras/stays have no detail routes.

## Phase 7 closed — 2026-12-29

All remaining `[~]` gaps in `PLAN.md` were closed in one session:

- **Dashboard widgets:** each widget menu has a Configure dialog (custom title +
  row limit for list widgets), saved in the `karvan-admin-ui` store; Reset layout
  clears it. `src/stores/admin-store.ts`, `dashboard-view.tsx`.
- **Bookings:** saved views can be pinned (sorted first, `admin-bookings-store`);
  booking calendar chips drag to another day (move the departure through the
  departures overlay; arrows change month while dragging); edit form has internal
  notes + attachments (new optional `notes` / `attachments` on `Booking`); the
  booking detail customer card has an Edit customer dialog shared with the
  customer profile (`customers.update` through the customer overlay).
- **Departures:** edit dialog on the detail page (start date, capacity, status,
  guide, price override), `/admin/departures/new` create page, saved views + CSV
  export on the list; all writes persist through the new `karvan:admin-departures`
  overlay and are read by the bookings calendar/options too.
- **Finance:** payouts list has status actions (scheduled → sent → paid, persisted
  in `karvan:admin-payouts`); finance report has a CSV export; invoice create now
  persists in `karvan:admin-invoices` (closes the L-057 gap).
- **Marketing:** gift cards (create + activate/deactivate), referrals (create),
  banners (create + activate/deactivate), each persisted in its own overlay key.
- **Messages:** all new keys in `messages/{en,fa}.admin.json` (deep-merged, L-063).
- **QA:** `scripts/qa-phase7.mjs` now runs 203 checks (widget configure, pin view,
  notes/attachments, customer edit from booking, calendar drag move, departure
  create/edit/saved view, payout action, report export, gift card/referral/banner
  create) → `203/203 checks clean`, `QA_EXIT=0`.
- **Checks:** typecheck 0, lint 0, `KARVAN_MOCK_INSTANT=1 pnpm test:run` 132 pass
  (one build-departures test updated: options now list every tour + guide for the
  forms), build 0.
- **Lessons:** L-064 added (App Router restores cached route state after
  `router.push`, so a tabbed detail returned on its old tab and QA had to click
  Overview). Total: 64.
- **UpFork drafts:** Batch 2 (L-062, L-063, L-002, L-003, L-005, L-007, L-009,
  L-010, L-011, L-012) is still unsent. `search_lessons` ran for every topic (no
  exact match), but every `draft_lesson` call on 2026-12-29 10:30 UTC returned
  "10 lesson drafts without a product in a day is the most for one account …
  Try again tomorrow" although `my_lesson_drafts` showed `today: 0, waiting: 0`
  (earlier drafts were created 2026-12-28 16:31 UTC). Retry after that 24h window
  and include L-064; see `docs/lessons/DRAFT-QUEUE.md`.

## Phase 8 — start here (2026-12-29)

Phase 8 has **not started**: every `PLAN.md` Phase 8 item is still `[ ]`.

**Done (Phase 7, verified and pushed as `8dafd74`):**
- Full ops console `/admin` (shell, dashboard with widget configure/reorder/hide/
  reset, bookings, departures with create/edit/saved views/CSV, tours, catalog,
  customers, finance incl. payouts actions + report CSV, promotions/gift cards/
  referrals/banners create+actions, leads, reviews/support, partners, content,
  reports, settings 16 sections). All admin writes persist in localStorage
  overlays (`src/lib/mock/local-overlay.ts` keys).
- QA: `scripts/qa-phase7.mjs` → 203/203; earlier `qa-phase1..6.mjs` exist and were
  green at their phase close (re-run them in Phase 8 if needed).
- Lessons: 64 in `docs/LESSONS.md` + `docs/lessons/LESSONS.md`; queue in
  `docs/lessons/DRAFT-QUEUE.md` (Batch 2 pending — see session state above).
- Docs: `STACK.md`, `DECISIONS.md`, `IMAGES.md`, `CREDITS.md`, `README.md` exist;
  `CUSTOMIZATION.md` and the Phase 8 additions are still to write (see `PLAN.md`).

**Remaining to do in Phase 8 (from `PLAN.md` + `docs/BRIEF.md`):**
1. UpFork Batch 2 drafts first (11 lessons, see above).
2. Scripts required by `BRIEF.md`: `pnpm qa:screens` (every route in the registry;
   key pages 390/768/1440 × light/dark × en/fa; others 1440-light-en and
   390-dark-fa; saves to `.cache/qa/` with labeled contact sheets — open the
   sheets and fix overflow, clipping, RTL, contrast, broken images, spacing),
   `pnpm qa:a11y` (axe on every route, zero serious/critical — `@axe-core/playwright`
   is listed in `docs/STACK.md`), `pnpm qa:links` (no 404s, no `href="#"`, no
   console errors; separate real 404s from `?_rsc=` prefetch misses per L-030).
   Use the installed Chrome (`chromium.launch({ channel: "chrome" })`, L-009).
3. Passes: motion, empty/loading/error states everywhere, RTL, dark mode,
   accessibility, performance (LCP/CLS/INP budgets).
4. Open known gaps (tracked in the table above): 236 of 267 image slots unfilled
   (`docs/IMAGES.md` + `CREDITS.md` + contact sheets), MapLibre basemap, branded
   PDFs (`@react-pdf/renderer`) for itinerary/voucher/invoice, announcement bar,
   wishlist/compare header popovers, help articles in the palette, real app store
   badges.
5. Docs complete: `STACK`, `DECISIONS`, `CUSTOMIZATION`, `IMAGES`, `CREDITS`,
   `README`.
6. `marketing/screenshots/` 16 shots.
7. Record new lessons in `docs/LESSONS.md` + `docs/lessons/LESSONS.md` (and draft
   to UpFork within the daily cap — 10 per day), update `PLAN.md` + this handover
   at the end, commit and push (`feat(phase-8): …`).

**Environment notes for the next session:**
- **Session start (rule 13):** before any work, check the GitHub connection:
  `git remote -v` and `git ls-remote --heads origin` (or `gh auth status`).
  If it fails, tell the user in Persian first.
- QA needs `PORT=3005 pnpm start` after `pnpm build`; check the port is free first
  (`netstat -ano | grep ":3005.*LISTENING"` then `taskkill //F //PID <pid>`).
- Mock latency is on by default in the browser; `KARVAN_MOCK_INSTANT=1` for tests.
- Windows Git Bash; pnpm only; no sudo.

## Phase 8 follow-up — client bundle split and PDF check (2026-12-30, later)

Follow-up on the Phase 8 performance gap (D-034, D-038):

- **Server data gateway** (`src/app/api/data/[...path]/route.ts`): the browser
  `api` proxy now sends `POST /api/data/<namespace>/<method>` through
  `throughMockNetwork` (latency + error toggle kept) and the route handler runs
  `mockAdapter` on the server; SSR imports the adapter directly. The seeded db
  and faker are out of the client bundle (L-075). `local-overlay.ts` uses a
  memory storage fallback in Node (L-076).
- **Bundle cuts**: motion primitives rewritten without `motion/react`
  (IntersectionObserver + CSS); `CommandPalette` + `cmdk`, `ConciergePanel`,
  `DemoNavigatorPanel` and `MobileMenu` are `next/dynamic` and mount on open
  (`PaletteHotkey` owns the hotkeys, `MobileTabBar` is its own module);
  `ToastProvider` is no longer mounted (sonner out of first-load); announcement
  countdown only at >= sm, header catalog only on popover open; palette uses
  slim `api.search.index()`; Geist Mono and Vazirmatn are not preloaded
  (L-078); hero at `quality={55}` with `images.qualities: [55, 75]`.
- **Result**: first-load JS 540 KB -> 226 KB gz; `qa:perf` still exit 1 — JS
  226-242 KB (budget 180 KB), mobile LCP 1.6-4.1 s, INP passed in the second
  run (88-176 ms), CLS passes. The budget stays `[~]` (D-034) with the numbers
  in `docs/PERFORMANCE.md`. Budgets were not weakened.
- **PDF**: the title/summary overlap in `@react-pdf/renderer` was fixed with
  explicit `lineHeight` (L-077) and both locale PDFs were rendered in PDF.js
  and viewed (one A4 page, no overlap).
- **QA fixes after the gateway**: `qa:states` waits for `[data-empty-state]`,
  `qa:motion` waits for `networkidle` and measures transitions separately from
  animations in the normal pass (L-079); the `AppBand` QR got `title` and
  `aria-label` for `svg-img-alt`.
- **Lessons**: L-074..L-079; 79 total; copied to `docs/lessons/LESSONS.md` and
  added to Batch 5 in `docs/lessons/DRAFT-QUEUE.md`. UpFork still refused drafts
  on 2026-12-30 (10/day cap used by Batch 2); retry the next day.

**Final checks on this build:** typecheck 0, lint 0 errors (1072 warnings),
tests 133/133, build 0 (0 `MISSING_MESSAGE`), `qa:links` 121/121, `qa:a11y`
130/130, `qa:screens` 332/332, `qa:states` 81/81, `qa:motion` exit 0 (reduced
121/121, normal 9/9), `qa:perf` exit 1 (as above).
