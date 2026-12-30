# Karvan — Decisions

Every judgement call that the brief leaves open lands here, with the reason.
Newest last. A decision that is later reversed stays in the file with a
`Superseded by` line, so the reasoning is never lost.

---

### D-001 · TypeScript stays on 5.x, not 7.x
`npm view typescript version` returned `7.0.2`, which is newer than the brief's
late-2026 assumption and ahead of what `eslint-config-next`, `@types/react` and
the Next 16 type plugin were tested against. Starting on 5.9 keeps the first
phases green; a 7.x migration is a separate, testable change.
**Revisit:** Phase 8.

### D-002 · Vitest stays on 3.2.x for now
Vitest 5.1.2 is published, but the Vite/plugin-react chain that Next 16 ships
with is on the 3.x line. Upgrading together with the test runner's config is a
Phase 1 task, not a Phase 0 one.

### D-003 · pnpm installed globally with npm
`corepack enable pnpm` failed with `EPERM` on `C:\Program Files\nodejs\pnpm`
(no write access to the Node install directory). Installed `pnpm@12.29.0` into
the user npm prefix (`C:\Users\MAJID\AppData\Roaming\npm`) instead. Same binary
the brief expects, no admin rights needed.

### D-004 · Images come from keyless providers
The brief allows Unsplash/Pexels/Openverse/Wikimedia in order. We have no
Unsplash or Pexels key, so Phase 2's fetch script implements **Openverse**
(commercial + modification allowed) and **Wikimedia Commons** (CC0/PD/CC BY/CC
BY-SA) as first-class providers, with the Unsplash/Pexels adapters written but
disabled until a key appears in `.env.local`. No placeholders are used as a
silent fallback: if a slot cannot be filled the script fails loudly with the
list of missing slots.
**Revisit:** when the person supplies keys.

### D-005 · `en` is the default locale, `fa` the second
Matches the brief (§0.2). The initial scaffold had `dir="rtl"` on the root
`<html>`; that is replaced in Phase 1 by per-locale `[locale]` segments.

### D-006 · Design tokens move from `src/app/globals.css` to `src/styles/globals.css`
The brief's architecture (§4) puts styles in `src/styles/`. The Phase 0 sand/ink/
teal palette was a placeholder from the first session; Phase 1 replaces it with
the OKLCH "Silk Road Modern" tokens and the six presets.

### D-007 · `typecheck` runs `next typegen` before `tsc`
Next 16 only generates the `PageProps`/`LayoutProps` route helpers in
`.next/types`. Prefixing the script makes a clean checkout typecheckable
without a prior build. See L-006.

### D-008 · Presets use `data-theme` on `<html>`, dark mode uses `.dark`
`next-themes` owns the `.dark` class; the brand preset is a separate attribute
so the two never overwrite each other. "firouzeh" is the default and has no
attribute. Preset choice persists in `localStorage` (`karvan-theme-preset`).
See `src/config/themes.ts` and `src/components/theme/preset-provider.tsx`.

### D-009 · UI primitives are hand-styled Base UI wrappers, not the shadcn CLI output
The shadcn CLI (`shadcn@4.24.1`) was available, but the primitives needed the
Karvan tokens (20px cards, 12px controls, teal/saffron/highlight states) and
several had to follow the `.dark` class custom variant. The wrappers in
`src/components/ui/` import `@base-ui/react/*` directly and carry the token
styling; that keeps the dependency tree small (no Radix) and the styling honest.
Revisit if a later phase needs a primitive that is cheaper to take from the
registry than to wrap.

### D-010 · Screenshot QA uses the installed Chrome channel on this machine
The Playwright Chromium download timed out (L-009). `scripts/qa-phase1.mts`
launches `chromium.launch({ channel: "chrome" })`. The Phase 8 `qa:screens`
script should try `QA_CHANNEL` first and fall back to the bundled browser on CI.

### D-011 · Image filling is batched on purpose; 31 of 267 slots for now
This network downloads roughly six images in four minutes, and Phase 2 also
exposed that automatic selection needs a human eye on the contact sheet
(L-015). With your approval the phase filled the six home heroes plus the
Kyoto and Tokyo galleries (31 files), and the remaining slots are declared in
the manifest, marked MISSING in `.cache/contact-sheets/`, and scheduled for
Phase 8. `docs/IMAGES.md` holds the honest inventory and the four fixes to apply
then.

### D-012 · `formatPrice` labels toman itself instead of using `Intl` currency
`Intl` has no toman code; `fa-IR` renders `IRR` as "ریال" (L-016). IRT prices are
therefore formatted as a plain localised number with `تومان` appended, and the
mock rate table is quoted in tomans so no multiplication happens. Other
currencies keep `style: "currency"` so symbols and placement stay correct.

### D-013 · Image alt text comes from the manifest, never from the provider
Provider titles are file names as often as descriptions (`426A0864`). `build.ts`
reads alt text from the manifest slot (EN + FA) and only falls back to the
provider title if a slot is missing, which keeps every `KarvanImage` accessible.

### D-015 · The site layout holds no runtime reads
Under `cacheComponents`, a layout runs outside Suspense during prerender, so
reading params, headers, translations or the current time there blocks
prerendering for every page in the `(site)` group (L-020, L-021). The layout is
therefore a pure wrapper; pages call `setRequestLocale`, and `<CopyrightYear>`
reads the year on the client through `useSyncExternalStore`. Shared shell
messages live in `messages/<locale>.shell.json` and are deep-merged in
`src/i18n/request.ts`, so no feature file grows unbounded.

### D-016 · Social marks are hand-drawn, not imported
lucide-react 1.x removed brand icons (L-023). Six small SVGs in
`src/components/icons/social.tsx` cover the footer instead of adding a whole
icon pack for six shapes; they use `currentColor` and `1em` so they theme and
scale like the rest of the icon set.

### D-017 · Listing pages that read `searchParams` opt out of prerendering
`/tours` and `/destinations` read the query string for filters and sort, which
Cache Components treats as request-time data (L-027). They declare
`export const instant = false` instead of moving filtering into the client,
because a shareable, server-rendered filtered URL matters more on a listing page
than a few milliseconds. The rest of the public site stays prerendered.

### D-018 · Review dates are absolute, not relative
`formatRelative` needs the current clock, which the build rejects during
prerender (L-028). Review cards therefore show a real date. This is also the
better default for a review: "12 Oct 2026" stays true, "3 days ago" does not.

### D-019 · Placeholders are explicit, never silently swapped
Tour cards currently render the branded placeholder because their image slots
have no file yet (Decision D-011). `KarvanImage` renders a labelled, on-brand
block for a missing slot rather than a broken image or a grey square, so the gap
is visible during review and in the demo — the honest choice over hiding it.

### D-020 · The map and the route map are real interactions over a styled panel
MapLibre needs tiles and a key-less style URL that is a Phase 8 concern. Rather
than ship a dead placeholder, the listing map projects each tour's destination
coordinates to a marker with clustering-free hover/click behaviour, and the
itinerary map draws the real day-stop polyline with a day selector. Both read
timezone-correct lat/lng from the seed, so swapping in MapLibre later replaces
the canvas, not the logic.

### D-021 · The itinerary "download" is a print-ready document for now
`@react-pdf/renderer` adds a large dependency and a server route. What ships in
Phase 4 opens a branded, print-styled document built from the same itinerary data
and hands it to the browser's print-to-PDF, and the UI says so ("Print-ready; save
as PDF from the print dialog") instead of pretending to be a PDF. The branded PDF
route is tracked in PLAN.md for Phase 8.

### D-022 · Home is composed from section components, not one page file
The 15-section home was split into `src/components/home/*` (hero, discovery +
explorer, mid-sections, bottom-sections). A single 600-line page file was both
unwritable in one edit and impossible to review; each section now owns its own
markup and reads messages under `homeSections.*`, with the new copy in
`messages/<locale>.home.json` merged by `src/i18n/request.ts`.
The brief asks for 150–600ms latency and a seeded error toggle (§3). Rather than
scattering delays through twenty adapter methods, `wrapAdapterWithNetwork`
decorates every async method of `mockAdapter` in one place and is exported as
`mockApi`. Two escape hatches keep it usable:
`KARVAN_MOCK_INSTANT=1` disables the simulation entirely (used by the test
suite), and `resetDemoData` stays instant because it is a demo control rather
than a request. `setErrorRate(0–1)` drives the toggle; the Demo Navigator will
bind it to a slider in Phase 3.

### D-023 · Account pages are server wrappers around client-only views
Every `/account` page is a small server component that calls `setRequestLocale`
and renders a `"use client"` view. The views gate their first render on a
`useSyncExternalStore` hydration flag, so `new Date()`, `window` and the
localStorage overlay never run during prerender (L-021, L-042). No
`QueryProvider` is mounted in the account layout: the views share a small
`useAccountQuery(load, deps)` hook with `reload()` instead of adding a second
data-fetching layer. Mutations that must survive navigation write to the same
`localStorage` overlay as bookings (upsert arrays keyed by id plus `deleted` id
tombstones), and `resetDemoData()` clears all of them.

### D-024 · Removing a booking goes through the shared service layer
The Manage tab needed a cancel action that `/account/trips`, Payments and the
Phase 7 admin console all read, so `bookings.cancel(bookingId)` was added to the
API types, the mock adapter (overlay upsert) and the HTTP adapter (throws, like
the other account/admin-only methods). The HTTP adapter exposes every new
traveler-area namespace through `unavailableNamespace<T>()`, a Proxy that
rejects each call, so a real backend can fill them in one by one without
changing the components.

### D-025 · Date changes and cancellations write both the booking and a refund row
`bookings.changeDeparture(bookingId, departureId)` is the single path for the
Manage tab's date change. It rejects cancelled/completed bookings, unknown or
sold-out departures and the same departure; the new total uses
`fareAdjustment`, which adds only the unit-price delta to the existing total so
extras and coupons stay intact. Paid in full above the new total becomes a
`requested` refund row. `bookings.cancel` now also accepts the traveler's reason
and records a refund row from `calculateRefund`. Refund rows live in the
`karvan:account-refunds` overlay, merged into `accountPayments.refunds` and
cleared by `resetDemoData()`.

### D-026 · Console analytics are computed view models, and unbuilt modules are not links
`api.admin.dashboard(range)` returns `AdminDashboard` (brief §10.3), built by
`src/lib/mock/build-admin.ts` from the seeded database on every call — no KPI is
typed by hand and nothing is cached in a new table. Net revenue comes from
succeeded payments minus approved/paid refunds; the booking overlay is merged in
so a checkout made in the same browser appears. The console's date range,
compare toggle and collapsed sidebar live in one persisted zustand store
(`karvan-admin-ui`) so the top bar and the dashboard cannot disagree.
Modules that do not exist yet are rendered as disabled "Soon" items instead of
links: a phase-in-progress console must not ship 404s from its own navigation.

### D-027 · Bookings: one row builder, filter-only saved views, paginated list, wizard writes the overlay
Every bookings surface reads the same `AdminBookingRow`, built by
`src/lib/mock/build-bookings.ts` from the booking joined with its customer, tour
and departure. The list, the board and the side peek call `api.admin.bookings.list`;
the calendar, detail and edit use the same rows, so a status change in one place
is visible in all of them after `reload()`. Saved views store filter JSON only
(`karvan-admin-bookings` zustand store) and are applied to the list, so a view
can never show a different dataset than the list would. The list paginates at 25
rows and each board column shows 10 cards with the full count in the header:
321 seeded rows must not make a 20,000px page (L-052). The create wizard posts
`AdminBookingCreateInput`; the mock adapter builds the booking and writes the
same localStorage overlay as `/checkout` (D-023), so the new booking appears in
the list, calendar, board and dashboard. Edit sends only the changed fields
(`AdminBookingPatch`) after showing a before/after summary, and the total cannot
drop below the amount already paid. Bookings are real routes now (`READY_PATHS`
plus the `/admin/bookings/*` prefix), so the shell's search results and quick
create open them.

### D-028 · Departures: one row builder, filters computed in memory, manifest from booking parties
Every departures surface reads the same `AdminDepartureRow`, built by
`src/lib/mock/build-departures.ts` from the departure joined with its tour,
destination and guide. Seat numbers are never typed: `remaining = capacity -
sold - held` (never below zero), `fillPercent` is sold over capacity, and
`endDate` comes from the tour's `durationDays`. Revenue and passenger counts use
only non-cancelled bookings, and a booking party larger than the stored traveler
records yields passengers with `missing: true` instead of invented identities.
The list keeps its filter state in the component, sorts by start date and pages
at 25 rows (L-052); the calendar opens on the first future departure (L-053);
the detail route is prerendered for the first seeded departure via
`generateStaticParams`, with other ids rendered on demand and an honest not-found
panel. The module is read-only: editing a departure or assigning a guide is
left for the guides/tours modules.

### D-029 · QA scripts live in `scripts/qa/` and share one helper module
`pnpm qa:screens`, `qa:a11y` and `qa:links` run as TypeScript via `tsx` and
import the route registry directly, so a route cannot be missing from QA. Shared
browser setup (installed Chrome channel, persisted demo sessions, metrics, the
pooled runner) is in `scripts/qa/shared.ts`. Screens runs key pages in the full
9×4 matrix and all other routes at 1440-light-en and 390-dark-fa, writes
labelled PNG contact sheets with `sharp`, and also writes the 16 marketplace
shots to `marketing/screenshots/` (8 pages × light-en + dark-fa, 1440×900).
Screenshots are viewport shots so contact sheets stay readable; overflow,
broken images, raw i18n keys and HTTP errors are checked per page and saved to
`.cache/qa/screens-results.json`.

### D-030 · `qa:a11y` injects the transitive `axe-core`, no new dependency
`@axe-core/playwright` is not a direct dependency; `axe-core@4.14.1` is already
in the pnpm store via `eslint-plugin-jsx-a11y`. The script locates
`axe.min.js` under `node_modules/.pnpm` (or hoisted `node_modules`) and injects
it with `page.addScriptTag` (L-068). It runs WCAG 2.2 A/AA plus best-practice
rules and fails only on `serious` or `critical` violations, matching the brief.

### D-031 · Missing admin translations and the email-template route were fixed in Phase 8
`admin.customers`, `admin.destinations`, `admin.extras` and `admin.stays` had
only their dialog labels in `messages/*.admin.json`; every list, KPI, detail and
segment key rendered as raw text at runtime and logged `MISSING_MESSAGE` only in
the browser (L-065). All keys were added in both locales (deep-merged into the
working files, L-063), plus `admin.tours.review.missing*` validation messages.
The registry declared `/admin/settings/email-templates/[id]` with no matching
page (a 404 caught by `qa:links`, L-066); the new page renders the existing
`SettingsSectionView` for the email-templates section so the route resolves and
the editor stays one component. The settings tab bar now uses the locale-aware
`Link` instead of a hard-coded `<a href="/admin/...">`.

### D-032 · Image fill stays partial and is documented, not hidden
Phase 8 did not fill the remaining 236 image slots: the keyless providers took
about 4 minutes for 6 images in Phase 2, so a full fill is a multi-hour network
job. The honest inventory stays in `docs/IMAGES.md`, `docs/CREDITS.md` and the
image contact sheets; missing slots keep rendering the branded placeholder
(D-011, D-019) and every QA screenshot is taken with that state so buyers see
it clearly. The existing pipeline (`images:fetch/build/sheets`) is unchanged and
ready to finish the fill when keys or time are available.

### D-033 · Phase 8 pass results are verified by checks, not claims
Motion, empty/loading/error states, RTL, dark mode, accessibility and
performance were reviewed through the QA scripts and screenshot contact sheets,
not by assumption. The three QA scripts, typecheck, lint, 132 tests and build
must all exit 0; the final handover lists exactly which checks ran and which
UI states could not be verified in this session.

### D-034 · Performance budgets are measured and reported honestly: CLS passes, mobile LCP/INP/JS miss
`pnpm qa:perf` measures LCP, CLS, INP and script transfer bytes on a 4G +
4× CPU mobile profile (`docs/PERFORMANCE.md`). On 2026-12-30 CLS passed on
every page (≤ 0.004), desktop reference numbers were inside budget, and mobile
LCP (2.7–12s), INP (up to 2.6s) and first-load JS (~500 KB gz vs 180 KB) missed.
The cause is the client bundle: client views import `api` → mock adapter →
seeded database → faker. Fixing it is a data-layer change (precomputed seed or
route handlers), not a Phase 8 polish edit, so the `[~]` stays with the numbers
written down.

### D-035 · Motion, states and performance each have an automatic QA script
`qa:motion` checks every route with `prefers-reduced-motion: reduce` (all
animation/transition durations ≤ 0.05s, no infinite animation, scroll-behavior
auto) and key pages in normal motion (no animation or transition over 1.0s and
no infinite animation; restored after the L-079 weakening, see L-080).
`qa:states` drives the demo error switch to 100% (`karvan-demo-error-rate`),
checks the loading panel (`aria-busy`), the error panel (`role="alert"` +
retry button, no leaked error text) and — where a search field exists — the
empty state (`[data-empty-state]`) on every admin/account route.
`qa:perf` is described in D-034. `ErrorPanel` gained `role="alert"` and
`EmptyState` a `data-empty-state` hook so the audit checks real semantics.

### D-036 · Announcement bar, header popovers, palette help and store badges finished without new dependencies
- **Announcement bar** (`src/components/site/announcement-bar.tsx`): sits above
  the header, rotates three translated messages every 6s (no rotation with
  reduced motion), counts down to the end of the active `announcement` banner,
  and stays dismissed per campaign (`karvan-announcement-dismissed`). The end
  date is read on the client through a new `api.announcement.current()` method,
  because calling `listAdminBanners()` (which reads `new Date()`) in the site
  layout broke prerendering under Cache Components (L-020).
- **Wishlist / compare popovers** (`header-utilities.tsx`): both icons are now
  buttons with real contents from `api.wishlist.items` and `api.tours.list`,
  remove/clear actions, a count badge, and links to `/account/wishlist` and
  `/compare`.
- **Palette help articles**: new `api.help.list()` namespace; the palette loads
  them with destinations and tours and shows a Help articles group.
- **Store badges** (`store-badges.tsx`): two-line badge artwork with an icon
  replaces the text pills in the app band and footer. The QR in the app band is
  still the labelled decorative pattern (a real QR needs `qrcode.react`).

### D-037 · MapLibre basemap, branded PDFs and a real QR closed with three new dependencies
Added on the user's instruction to close the remaining open items (2026-12-30):
- **`maplibre-gl@6.23.1`** — `TourMapPanel` creates a MapLibre map with
  OpenStreetMap raster tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`),
  real markers as DOM buttons (price, hover/focus sync, click opens quick view),
  bounds fitting and the zoom/reset controls. The library is loaded with a
  dynamic `import()` inside the effect, so it stays out of first-load JS; the
  old styled canvas with the same markers remains as the fallback until the map
  is ready or when WebGL/tiles fail. MapLibre v6 needs its worker file: the
  bundler could not resolve the worker URL (`Worker failed to load`), so
  `maplibre-gl-worker.mjs` is copied to `public/maplibre/` and registered with
  `maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")`.
- **`@react-pdf/renderer@4.9.2`** — `GET /api/itinerary/[slug]?locale=en|fa`
  renders a branded A4 itinerary PDF on the server (`src/lib/pdf/itinerary.tsx`)
  with Vazirmatn (TTF, OFL) embedded from `public/fonts/` for Latin and Persian;
  the Download button on the tour page is now a real download link, Print stays.
  The library is imported only by that route, so it never reaches the client
  bundle. Route segment `runtime` config is not allowed with Cache Components —
  the route is nodejs by default and reads `request.url`/`params` at request time.
- **`qrcode.react@4.2.0`** — the app band QR is a real scannable SVG code for
  `NEXT_PUBLIC_APP_URL` (default `https://karvanjourneys.example/app`) instead of
  the decorative pattern.
- **Images**: a sequential retry with the keyless providers filled only
  `dest-santorini-1` (32 of 267 filled, 235 left) — Openverse/Wikimedia results
  mostly fail the quality gate, and parallel requests were throttled. The gap
  stays open (D-032). `pnpm images:build` and `scripts/images/credits.ts` were
  re-run; `docs/CREDITS.md` has 32 credits.


### D-038 · Mock adapter moves behind a server gateway; motion, sonner and overlays leave first-load JS
Implemented 2026-12-30 to work on the mobile performance budgets (D-034):
- **Server API gateway** (`src/app/api/data/[...path]/route.ts`): the browser `api`
  proxy calls `POST /api/data/<namespace>/<method>` through `throughMockNetwork`
  (latency + seeded error toggle kept), and the route handler runs `mockAdapter`
  on the server. On the server (SSR) `api` dynamically imports `mockAdapter`
  directly. The seeded db and faker are no longer in the client bundle.
  `local-overlay.ts` now falls back to a module-level memory storage in Node so
  demo mutations persist in the server process; jsdom tests keep localStorage.
- **Slim search index** (`api.search.index()`): the command palette loads
  destinations/tours/help titles only, not the 205 KB tours list.
- **Motion primitives** (`src/components/motion/primitives.tsx`): rewritten with
  IntersectionObserver + CSS transitions; `motion/react` no longer ships.
- **Lazy overlays**: `CommandPalette` (and `cmdk`), `ConciergePanel`,
  `DemoNavigatorPanel`, `MobileMenu` are `next/dynamic` + store-gated render;
  `PaletteHotkey` owns Cmd/Ctrl+K and `/`; `MobileTabBar` is its own module.
- **Fetch gating**: announcement countdown only at >= sm; header catalog only when
  a popover opens.
- **Fonts/hero**: `preload: false` for Geist Mono/Vazirmatn, Arabic subset only;
  `images.qualities: [55, 75]` with hero at 55 (L-078).
- **Result**: first-load JS 540 KB -> 226 KB gz; `qa:perf` still exits 1
  (JS 226KB > 180KB, mobile LCP ~2.2-4.6s, INP 200-1264ms; CLS passes). The
  next budget gap is framework baseline (~164 KB gz: react-dom 72, Next runtime
  46, next-intl 13, next/image 12, tailwind-merge 9, next nav 7, turbopack 5)
  plus ~62 KB of app shell code; see `docs/PERFORMANCE.md`.
- **PDF**: title/summary overlap fixed with explicit lineHeight (L-077) and
  verified in PDF.js for en and fa.
- **QA timing**: after the server gateway, `qa:states` waits for the
  `[data-empty-state]` element (5s max) instead of a fixed 1100 ms after typing a
  search, and `qa:motion` waits for `networkidle` before measuring normal-motion
  transitions on key pages (the loading skeleton has a transient 2s pulse). The
  assertions and thresholds are unchanged.
- **L-080 (later the same day)**: the normal-motion pass in `qa:motion` is strict
  again — it measures `maxDuration` (animation + transition) and fails on any
  animation over 1.0s **or** any infinite animation. The `/checkout` hold-timer
  dot was fixed instead of the test: `animate-pulse` (2s infinite) became the
  finite 0.9s `animate-hold-pulse` that restarts per tick (`key={secondsLeft}`).
- **QR a11y**: the `QRCodeSVG` in `AppBand` now gets `title` and `aria-label` (the
  scan label), clearing the `svg-img-alt` axe violation on the home page.
