# Karvan — PLAN

Living checklist for the whole template. Source of truth for scope is
`docs/BRIEF.md`; this file is the resume point between sessions. Tick a box only
when the thing exists, is wired to data, and has been looked at in a screenshot
(for pages) or a test (for logic).

**Start a new session by reading [`docs/HANDOVER.md`](docs/HANDOVER.md)** — it has
the commit history, the verified state, the known gaps and the next phase brief.

Legend: `[ ]` open · `[x]` done · `[~]` partial (say what is missing).

---

## Phase 0 — Plan
- [x] Read the brief end to end
- [x] Package manager switched to pnpm, versions verified (see `docs/STACK.md`)
- [x] `src/config/routes.ts` — single route registry
- [x] `PLAN.md`, `docs/STACK.md`, `docs/DECISIONS.md` started
- [x] `docs/LESSONS.md` — running log of everything learned while building

## Phase 1 — Foundation
- [x] Scaffold move: `[locale]` segment, `(site)` group
- [x] Design tokens in OKLCH, light + dark (`src/styles/globals.css`)
- [x] Six theme presets: Firouzeh, Lapis & Gold, Sahara, Fjord, Jungle, Noir Luxe
- [x] Fonts: Instrument Serif (display), Geist (UI), Geist Mono, Vazirmatn (fa)
- [x] Dark mode (class strategy, no flash, respects system)
- [x] `next-intl` with `en` + `fa`, locale switcher that preserves the route
- [x] RTL plumbing: logical utilities, mirrored icons, `dir` per locale
- [x] Motion primitives + `prefers-reduced-motion`
- [x] shadcn/ui (Base UI) installed and restyled to Karvan tokens
- [x] Brand: logo (full/mark/mono/inverted), favicons, PWA icons, OG image route
- [x] `/design-system` page: tokens, type scale, buttons, inputs, cards, badges, charts, motion, RTL preview

## Phase 2 — Data & media
- [x] zod schemas for every entity
- [x] Seeded mock db (fixed faker seed) + hand-written flagship content
- [x] Typed service layer `src/lib/api/*` with mockAdapter + httpAdapter stub
- [x] React Query hooks, simulated latency, seeded error toggle
- [x] Currency + number + date formatting (`Intl`, Jalali for `fa`)
- [x] Image manifest (`scripts/images/manifest.ts`) — 267 slots
- [x] `pnpm images:fetch` — Openverse + Wikimedia (no key), lock file
- [x] `pnpm images:build` — sharp → avif/webp, blurDataURL, dimensions
- [x] Contact sheets generated **and visually reviewed**
  - `[x]` reviewed the hero + Kyoto/Tokyo sheets; they exposed a wrong image
    and a missing alt text, both fixed. All 267 slots are filled (Pixabay,
    2026-12-31); the full contact-sheet review is still open.
- [x] `docs/CREDITS.md` + `/credits` page data
  - `[x]` `docs/CREDITS.md` has 267 rows (one per slot, 2026-12-31). The
    `/credits` **page** itself is Phase 4.
- [x] **Images filled**: 267 of 267 slots (Pixabay API, 2026-12-31). See
  `docs/IMAGES.md` and `docs/CREDITS.md`.

## Phase 3 — Global shell
- [x] Header: liquid glass, scroll morph, hide-on-scroll
- [x] Mega menus (Destinations, Tours, Travel Styles) with hover intent + keyboard
- [x] Mobile nav sheet + signed-in bottom tab bar
- [x] Currency & language popover
- [x] Command palette (⌘K, `/`), search across tours/destinations/pages/help
  - [x] help articles in the palette — `api.help.list()` feeds a Help articles
    group (closed in the Phase 8 session).
- [x] Karvan AI Concierge panel with `MockAIProvider`
- [x] Rich footer (pre-footer CTA, newsletter, 5-col links, trust, app row, legal)
  - [x] App Store / Google Play badge artwork (`StoreBadges`) and a real
    scannable QR code (`qrcode.react`, value from `NEXT_PUBLIC_APP_URL`).
- [x] Demo Navigator (gated by `NEXT_PUBLIC_DEMO_MODE`)
- [x] Cookie consent, toasts, back-to-top, route progress bar, skip link
- [x] Announcement bar above the header (countdown + rotating messages) —
      `AnnouncementBar`, countdown to the active admin announcement banner
- [x] Wishlist / compare popovers with real contents — header utilities open
      panels with saved trips and the compare set, with remove/clear actions

## Phase 4 — Public site
- [x] `/` home — all 15 sections of §8.1: hero + trip search console, quick
      discovery rail, deals bento, destination explorer, trending rail with tabs,
      why Karvan, how it works, travel styles, signature journey, coupons, review
      wall, journal, searchable FAQ, app band, press line
- [x] `/tours` listing — faceted filters, URL state, sort, grid/list/**map split**
      views, **load-more + infinite scroll**, **quick-view dialog**, empty state
- [x] `/tours/[slug]` detail — gallery + **lightbox**, key facts, itinerary with
      **route map**, inclusions, designer note, reviews, departures table,
      **section nav scrollspy**, booking widget, **print-to-PDF itinerary**
- [x] `/destinations` + `/destinations/[slug]` (region tabs, climate chart, real from-prices)
- [x] `/travel-styles/[slug]`
- [x] `/deals`
- [x] `/plan-a-trip` (5-step wizard that writes a real Lead)
- [x] `/compare`
- [x] `/track-booking` (reference lookup with status timeline)
- [x] `/journal` + `/journal/[slug]`
- [x] `/about`
- [x] `/contact` (form writes a real Lead)
- [x] `/help` + `/help/[category]/[article]` — the index search reads `?q=`,
      filters both lists, echoes the query and shows an empty state (L-035).
- [x] `/gift-cards`, `/partners`, `/careers`
- [x] `/legal/*`, `/credits`, `/sitemap`
- [x] MapLibre basemap: `TourMapPanel` uses `maplibre-gl` (lazy-loaded) with
      OpenStreetMap raster tiles, real markers, bounds fitting and zoom controls;
      the styled canvas stays as the fallback until the map is ready.
- [x] A true branded PDF via `@react-pdf/renderer`: `GET /api/itinerary/[slug]?locale=en|fa`
      (Vazirmatn embedded, `src/lib/pdf/itinerary.tsx`), wired to the Download
      button; Print still opens the print-ready page.
- [x] Tour cards and every other slot use real images; all 267 slots are filled
      (Pixabay, 2026-12-31). The branded placeholder stays only as a fallback
      (Decision D-011).

## Phase 5 — Booking & auth
- [x] `/checkout` multi-step (travelers → extras → payment → review)
- [x] `/checkout/success/[ref]`, `/checkout/failed`
- `[~]` PDFs: itinerary, voucher, invoice — the itinerary (`GET /api/itinerary/[slug]`)
      and the invoice (`GET /api/invoice/[id]`) download as branded PDFs
      (`@react-pdf/renderer`, D-037, row 59); the voucher still downloads as a
      print-ready text document in the browser.
- [x] Auth pages (login, register, forgot, reset, verify, two-factor, magic-link, onboarding)
- [x] System pages: 404, 500, maintenance, coming soon, offline

## Phase 6 — Traveler area
- [x] Account shell (sidebar/bottom tabs, tier card)
- [x] Overview, trips, trip detail, wishlist, payments, rewards, reviews, travelers, messages, notifications, settings ×4

## Phase 7 — Ops console
- [x] Admin shell — grouped searchable sidebar (collapsed state persisted), workspace switcher,
      top bar with breadcrumbs, ⌘K global search over bookings/customers/tours/invoices,
      quick-create menu, date-range context, notifications (fed by the action center),
      theme/locale toggles, avatar menu, shortcuts dialog (`?`), mobile drawer
- [x] Dashboard `/admin` — 6 KPI cards with sparkline + delta, revenue/bookings combo chart
      with previous-period line, departures (7-day window, labelled fallback when empty),
      pipeline donut, conversion funnel, top destinations (bubble map + ranked list),
      top tours table, occupancy heatmap, action center, channel performance,
      recent activity, team on duty. All figures computed from the seeded db
- [x] Shell gaps: quick create opens all five targets (booking, tour, customer, promotion,
      invoice); global search opens bookings, customers, tours and invoices; `/admin/reports`
      is a live hub. Dashboard widgets reorder by drag or menu, hide, reset, and configure
      (custom title + row limit) from their menu (persisted in this browser).
- [x] Bookings module (brief §10.2: list/calendar/board/new/[ref]/[ref]/edit)
  - [x] List `/admin/bookings`: shared sortable DataTable + cards on mobile, 25-row pagination,
        saved views (4 built-in + user views persisted in this browser), status/channel/payment/
        tour filters, debounced search, CSV export, side-peek drawer
  - [x] Calendar `/admin/bookings/calendar`: month / week / 8-week timeline over seeded
        departures, opens on the next departure month, Today + prev/next, unscheduled count
  - [x] Board `/admin/bookings/board`: six status columns, drag and drop, per-card status select,
        column totals, first 10 cards per column (full counts kept)
  - [x] Create `/admin/bookings/new`: four-step wizard (tour + departure, customer, party + price
        with suggested total, review) writing through the booking overlay
  - [x] Detail `/admin/bookings/[ref]`: summary cards + tabs (overview, travelers, payments,
        activity timeline), traveler passports, payments/refunds/invoices, internal notes and
        attachments, and an Edit customer dialog that writes the customer overlay
  - [x] Edit `/admin/bookings/[ref]/edit`: status, departure, party, total, notes and
        attachments with a live summary of changes and validation against the paid amount
  - [x] Saved views can be pinned (sorted first); booking calendar chips drag to another day
        (and month via the arrows) to move a departure; bulk actions (status, reminder, CSV
        export) and the column chooser are done
- [x] Departures module (brief §10.2: list/calendar/[id])
  - [x] List `/admin/departures`: shared DataTable + cards on mobile, 25-row pagination,
        debounced search (tour, destination, id), status chips with stable counts, tour and
        seat-capacity filters, computed seat bar, side-peek drawer
  - [x] Calendar `/admin/departures/calendar`: month / week / 8-week timeline, opens on the
        next departure, chips link to the detail, booked-value footnote
  - [x] Detail `/admin/departures/[id]`: stats, capacity panel (sold/held/remaining), trip
        panel, passenger manifest with passport gaps flagged, bookings on the departure, and
        an edit dialog (start date, capacity, status, guide, price override)
  - [x] Create `/admin/departures/new`; saved views and CSV export on the list
- [x] Tours (list, builder wizard, overview)
- [x] Destinations, extras, stays (list + destination detail; create/edit dialogs persist through the overlay)
- [x] Customers + segments (list, detail, segments; quick-create at `/admin/customers/new`)
- [x] Finance: payments, refunds, invoices list/detail/new (invoices persist in the overlay),
      payouts with status actions (scheduled → sent → paid, persisted), finance report with CSV
      export
- [x] Promotions, gift cards, referrals, banners: promotion create, gift card create and
      activate/deactivate, referral create, banner create and activate/deactivate
- [x] Leads pipeline + proposal builder (pipeline list, lead detail with proposal draft)
- [x] Reviews moderation, support inbox (approve/hide, ticket list + detail with reply)
- [x] Suppliers, guides, agents (lists; supplier detail)
- [x] Content (journal list + editor view, pages, FAQs, media)
- [x] Reports hub
- [x] Settings (16 sections incl. roles matrix, email template editor, audit log — editable,
      saves persist in this browser)

## Phase 8 — Polish & QA
- [x] Motion pass — `pnpm qa:motion`: 121/121 routes clean with reduced motion (durations ≤ 0.05s, no infinite animation, scroll-behavior auto); 9/9 key pages in normal motion under 1.0s, no infinite animations (D-035).
- [x] Empty / loading / error states everywhere — `pnpm qa:states`: 81/81 admin/account routes clean (loading 78, error 78, empty 26/26 searchable; 3 routes have no client data). Found and fixed the one-level network wrapper that left admin calls instant and deaf to the error switch (L-070, D-035).
- [x] RTL pass — every `fa` route renders `dir="rtl"` and passes `qa:screens`, `qa:a11y` and `qa:links`.
- [x] Dark-mode pass — dark variants pass the screen matrix and axe.
- [x] Accessibility pass (axe, zero serious/critical) — `qa:a11y` 130/130 clean.
- `[~]` Performance pass — `pnpm qa:perf` measures it (`docs/PERFORMANCE.md`, D-034). After perf Phase 1 and 2 (data-layer split, tailwind-merge removed, lazy footer/tab bar, lighter hero): CLS passes (≤ 0.004), first-load JS is 172–180 KB gz on most pages, and `/tours/[slug]` passes. Still open on mobile 4G + 4× CPU: LCP 2.0–3.0s (budget 2.0s) and INP up to 0.35s (budget 200ms). Phase 3 (replace `next/image`, inline SVG icons, smaller hero) is the next step.
- [x] `qa:screens`, `qa:a11y`, `qa:links` all green — links 121/121 pages, a11y 130/130, screens 0 failures (see `docs/HANDOVER.md`).
- [x] Docs complete: STACK, DECISIONS, CUSTOMIZATION, IMAGES, CREDITS, README
- [x] `marketing/screenshots/` 16 shots
- `[~]` Known gaps kept honest: mobile performance budgets (D-034) and the full contact-sheet review of the 267 images remain open. Closed: all 267 image slots (Pixabay, 2026-12-31), announcement bar, wishlist/compare popovers, help articles in the palette and badge artwork (D-036), MapLibre basemap, branded itinerary PDF (`@react-pdf/renderer`) and real QR (`qrcode.react`) (D-037). The invoice now downloads as a branded PDF (row 59); the voucher is still a
print-ready download, not a branded PDF.

---

## Upgrade matrix (§12 of the brief)
Every row must be implemented; see the brief for the exact expectation.
Checked against the code on 2026-12-31. `[~]` rows are built but miss part of
the brief and say what is missing.

- [x] 1 Single-row liquid-glass header with mega menus
- [x] 2 ⌘K command palette
- [x] 3 Hero Trip Search Console (where/when/who/style)
- [x] 4 Deals bento with countdowns
- [x] 5 Quick-discovery chip rail
- [x] 6 Cinematic hero + animated route line, 3D globe explorer — the hero
  crossfade and animated route line are built, and the home destination explorer
  now has an SVG orthographic globe (no new dependency): region tabs move the
  globe centre and filter the cards, dots select a destination, link goes to the
  filtered destinations page
- [x] 7 Destination Card v2
- [x] 8 Region tabs synced to globe/map — the destinations page has a MapLibre
  map tied to the `?region=` tabs and the URL: tabs filter markers and the grid,
  the map fits the active region, and clicking a marker selects it (and switches
  the tab to its region)
- [x] 9 Tour rails with tabs
- [x] 10 Tour Card v2 (grid/list/compact)
- [x] 11 Signature tier
- [x] 12 Ticket coupon with tear-off copy — perforated ticket, code stub, copy
  confirm, tear-off nudge and one-shot confetti burst on copy, and a terms
  tooltip built from the seeded coupon (min spend, end date, first-booking,
  redemption cap)
- [x] 13 Review wall — rating summary, distribution, filters, verified badges,
  photos, and video reviews (poster + play opens a player dialog; seeded clips
  in `public/videos/`, `Review.video` in the schema)
- [x] 14 Searchable categorized FAQ
- [x] 15 Night app band with device frame
- [x] 16 Six-part rich footer
- [x] 17 Locale & currency popover
- [x] 18 Recently-viewed rail (home, tours listing, tour detail + palette
  section)
- [x] 19 Grouped actionable notifications
- [x] 20 Theme customizer with 6 presets — 6 presets plus light/dark/system and
  font pairing, corner-radius scale and density controls (design-system preset
  switcher; persisted in this browser as `data-font`/`data-radius`/`data-density`)
- [x] 21 Faceted filters with histogram — facets, price range, price histogram,
  mobile sheet with live count, and saved searches (save the current filter
  query with a name, re-apply or remove; kept in this browser)
- [x] 22 Sort + Grid/List/Map control
- [x] 23 Infinite scroll + Load more
- [x] 24 Gallery + lightbox
- [x] 25 Key-facts grid + activity meter
- [x] 26 Highlights with photos + designer's note
- [x] 27 Itinerary timeline synced to route map + PDF
- [x] 28 Booking widget with live breakdown
- [x] 29 Reviews module with category scores — review list with rating, photos
  and replies, category score bars computed from the tour's reviews, and an AI
  summary through the `AiProvider` seam (`MockAIProvider.reviewSummary`)
- [x] 30 Two-column inclusions + extras
- [x] 31 Know-before-you-go + cancellation timeline
- [x] 32 Auth split screens with distinct photos
- [x] 33 Editorial 404 + 500/maintenance/coming-soon/offline
- [x] 34 Dedicated account shell
- [x] 35 Next-trip countdown + readiness checklist
- [x] 36 Trip cards with payment progress
- [x] 37 Boarding-pass summary + status timeline
- [x] 38 Wallet with card visuals
- [x] 39 Notification center + matrix
- [x] 40 Profile + security + preferences + privacy
- [x] 41 Rewards hub with referral
- [x] 42 KPI cards with sparkline + compare
- [x] 43 Revenue & bookings combo chart
- [x] 44 Action center (rows are informational until their modules ship)
- [x] 45 Correct conversion funnel
- [x] 46 Departures seat-fill + occupancy heatmap
- [x] 47 Channel performance
- [x] 48 Bubble map + ranked destinations (styled panel; MapLibre basemap done, D-037)
- [x] 49 Top tours table
- [x] 50 Month/Week/Timeline calendar + Kanban
- [x] 51 Booking wizard with diff review
- [x] 52 Booking detail with tabs + timeline
- [x] 53 CRM with timeline + segments
- [x] 54 Tour builder wizard
- [x] 55 Destination editor with climate data
- [x] 56 Tour overview analytics
- [x] 57 Promotions with coupon builder
- [x] 58 Ledger + refunds + payouts
- [x] 59 Invoice builder with A4 preview — live A4 preview in the builder and
  the detail view, branded PDF download (`GET /api/invoice/[id]?locale=` via
  `@react-pdf/renderer`), and mark-sent / mark-paid actions persisted through
  the invoice overlay
- [x] 60 General + Branding + Localization + Booking rules
- [x] 61 Team with invites
- [x] 62 Roles & permissions matrix
- [x] 63 Email template editor — dedicated editor on `/admin/settings/email-templates/[id]`:
  visual block list (heading, paragraph, detail row, button) with reorder/remove/add,
  variable chips (`{{customerName}}` etc.), EN/FA tabs with RTL preview,
  desktop/mobile device preview and a simulated send-test; edits persist in
  this browser
- [x] 64 Review moderation queue — approve/hide queue with KPIs, sentiment
  column, operator reply dialog (with templates) and a per-review feature
  toggle; edits persist in the browser overlay (`karvan:admin-reviews`)
- [x] 65 Demo Navigator + `/design-system` + `docs/`
- [x] 66 No floating "Buy Now"
