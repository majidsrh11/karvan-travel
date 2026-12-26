# Phase 6 — Traveler area ("My Karvan", `/account`)

You are building Phase 6 of **Karvan**, a bilingual (English / Persian, RTL) travel
and tour operator template. Phases 0–5 are complete and pushed (`main` at
`f9d12f9`). Work in `C:\majid\Karvan\karvan-travel`. Use **pnpm 12.29.0 only**.

You implement, verify and report. **Do not commit or push.** The leader reviews
your work, runs the checks again, and commits and pushes when everything passes.

## Read before writing any code

1. `.github/copilot-instructions.md` — session rules.
2. `docs/BRIEF.md` — §9 (Traveler area, lines 436–483), §4.1 route map, §5 design
   system, §8.15–§8.17 (checkout/auth you build on), §12 upgrade matrix rows
   34–41.
3. `docs/HANDOVER.md` — current state, known gaps, constraints learned.
4. `docs/DECISIONS.md` — 21 decisions; do not re-litigate them.
5. `docs/LESSONS.md` — all 44 lessons. Pay special attention to:
   - L-020, L-021, L-022, L-026, L-027, L-028 (layout/prerender rules),
   - L-029, L-031 (JSON messages only checked at build; wrong namespace renders raw keys),
   - L-037 (demo credentials must match the seed, never typed by hand),
   - L-040, L-042 (bookings created in `/checkout` live in browser `localStorage`;
     a server page cannot see them — use a client component fallback),
   - L-041 (`Field` clones its direct child; a wrapper `<div>` steals the `id`),
   - L-043 (do not name a JSX prop `ref`; the lint rule mistakes it for a React ref).
6. `PLAN.md` — "Phase 6 — Traveler area" and the upgrade matrix rows 34–41.
7. Existing Phase 5 code you must integrate with: `src/lib/auth/session.ts`,
   `src/lib/auth/validation.ts` (`DEMO_ACCOUNTS`), `src/lib/mock/local-overlay.ts`,
   `src/lib/api/{types,mock-adapter,hooks}.ts`, `src/components/checkout/*`,
   `src/components/site/*` (header, command palette, demo navigator).

## Deliverables (brief §9 — every item, both locales)

### Shell
- Route group under `src/app/[locale]/(account)/account/…` with its **own app
  shell** — NOT the marketing header/footer.
- Left sidebar (collapsible to icons; bottom tab bar on mobile): Overview,
  My Trips, Wishlist, Payments, Rewards, Reviews, Travelers & Documents,
  Messages, Notifications, Settings. Top bar: search, currency/language,
  notifications, "Book a new trip" button, avatar menu. Sidebar footer: tier
  card (`Voyager · 2,340 pts · 660 to Nomad Elite` progress ring) and referral
  shortcut.
- Signed-out or wrong-role visitors get a clear sign-in prompt (link to
  `/login`), not a blank screen. The demo session from Phase 5 must work.
- Add every account route to `src/config/routes.ts` (single route registry) so
  the Demo Navigator and `/sitemap` pick them up.

### Routes (all 16 from brief §4.1)
`/account` · `/account/trips` · `/account/trips/[ref]` · `/account/wishlist` ·
`/account/wishlist/[collection]` · `/account/payments` · `/account/rewards` ·
`/account/reviews` · `/account/travelers` · `/account/messages` ·
`/account/messages/[thread]` · `/account/notifications` ·
`/account/settings/profile` · `/account/settings/security` ·
`/account/settings/preferences` · `/account/settings/privacy`

Implement every feature in §9.1–§9.11:
- **Overview**: next-trip hero card with live countdown, mock weather chips,
  status pill, quick actions; readiness checklist with progress ring; stats tiles
  with sparklines; passport stamps + travel map; recommendations rail;
  price-drop alerts; recent activity; referral card.
- **My Trips**: tabs Upcoming / Past / Cancelled / Requests; trip cards with
  payment progress bar and next action; filters, sort, search; empty state.
  **A booking created in `/checkout` must appear here** (L-040/L-042 — read the
  overlay on the client or provide a client fallback).
- **Trip detail**: boarding-pass header + status timeline; tabs Itinerary,
  Documents, Travelers, Payments, Add-ons, Messages, Manage (date change with
  fare difference, cancel flow with refund calculator); post-trip review prompt.
- **Wishlist**: collections with cover mosaics, create/rename/share, move items,
  notes, price-drop toggle, compare, sort.
- **Payments**: saved methods with card visuals, add-card dialog with live
  preview, transaction history table, invoices, refunds tracker, gift-card/credit
  balance.
- **Rewards**: tier hero (Explorer → Voyager → Nomad Elite), points history, ways
  to earn, redeem catalog, referral link + QR + invited friends, gift cards.
- **Reviews**: to-review list, published reviews (edit/delete/operator replies),
  composer with category stars, photos, traveler type, anonymous option.
- **Travelers & Documents**: saved co-traveler profiles (passport masked, expiry
  chips), document vault with expiry reminders.
- **Messages**: inbox with unread states and search, thread view with
  attachments, quick replies, satisfaction rating.
- **Notifications**: center (All / Bookings / Payments / Deals / System, mark all
  read, grouped by day) + preferences matrix (rows × Email/SMS/WhatsApp/Push) with
  quiet hours.
- **Settings**: Profile (avatar, info, airport, bio); Security (password change
  with strength meter, 2FA setup QR + recovery codes, sessions, login history);
  Preferences (language, currency, calendar, units, interests, dietary, seat/room,
  marketing); Privacy (download my data, delete account with typed confirmation).

### Data and logic
- Add zod schemas and mock db data for everything new (wishlist collections and
  items, saved payment methods, transactions, rewards ledger, referrals, saved
  travelers, documents, notifications, notification preferences, message
  threads). Use the seeded faker pattern (fixed seed) and extend the service layer
  `src/lib/api/*` so components never read the db directly.
- Mutations that must survive navigation (wishlist edits, saved travelers,
  notification reads, message replies, settings) must persist the same way as
  bookings: mirror into `localStorage` via `src/lib/mock/local-overlay.ts`, keep
  reads server-safe, and clear them in `resetDemoData()` (L-040).
- All UI text comes from message JSON files (new `messages/<locale>.account.json`
  merged in `src/i18n/request.ts`), both `en` and `fa`. Parse every JSON file after
  editing.
- Reuse the existing tokens, UI primitives, forms, cards, tables and motion
  primitives. Do not introduce a new UI library without recording a decision in
  `docs/DECISIONS.md`.

### QA
- Add `scripts/qa-phase6.mjs` in the style of `scripts/qa-phase5.mjs`
  (`chromium.launch({ channel: "chrome" })`, separate real 404s from `?_rsc=`
  prefetch misses, wait on elements instead of fixed delays — L-044).
- Cover every account route in both locales (`en` and `fa`), mobile viewport,
  overflow, broken images, raw i18n keys, page errors, and at least these flows:
  a booking created via `/checkout` appears in `/account/trips`; opening its trip
  detail; creating/renaming a wishlist collection; sending a message reply;
  toggling a notification preference; saving a traveler profile; cancel flow.
- Review the screenshots yourself and fix what looks wrong.

## Constraints that have bitten this project
- Layouts under `[locale]` must contain no params/headers/translations unless
  they call `setRequestLocale` first (L-020). Prefer putting data reads in pages.
- No `new Date()` or `Math.random()` in render/prerender paths (L-021, L-022,
  L-028). Use `<CopyrightYear>`, `useSyncExternalStore` with a constant server
  snapshot, or fixed seed dates.
- Every dynamic route needs a non-empty `generateStaticParams` (L-026).
- Pages reading `searchParams` need `export const instant = false` (L-027).
- A wrong i18n namespace renders the raw key and still passes typecheck, lint,
  tests and build (L-031) — probe the rendered text in QA.
- No `QueryProvider` is mounted in the app right now; do not assume React Query
  hooks work in a new layout without mounting a provider (and record that decision
  if you mount one).

## Lessons — mandatory, high quality
While you work, append **every lesson you discover** to `docs/LESSONS.md`,
continuing the numbering from **L-045**. These lessons will be published on
upfork.dev and turned into articles, so each one must be complete and honest:
- the exact kind (`my-mistake`, `not-in-docs`, `tools`, `domain`, …),
- what you assumed, what actually happened (quote the exact error text),
- why it happened,
- the fix and the exact evidence (commands, test names, counts, exit codes),
- the scope (where else this will matter in later phases).
If a claim was not verified by running something, write **Unverified** and say
so. Also append any real decisions to `docs/DECISIONS.md`, and record anything
deferred in `PLAN.md` as `[~]` with the gap stated.

### Record every lesson in UpFork at once (mandatory)
Every lesson you add to `docs/LESSONS.md` must also be recorded **right away**
as a private draft in the user's UpFork account with the MCP tool
`draft_lesson` (server `majid.upfork.dev`). Do not wait for the end of the phase.
- Call `search_lessons` first with the error text or package, so you do not
  repeat a published lesson.
- Use the user's earlier way: leave `product` out (no product), `kind`
  `tools` (or the true kind if it is not a tools lesson), `learned_by` `ai`,
  and `model` = your own model name.
- Fill every field from the LESSONS.md entry: `title` (clear, up to 120 chars,
  not a command line), `rule` (up to 200 chars), `snippet` (before/after,
  up to 1500), `check` (up to 400), `applies_to`, `assumed`, `happened`,
  `fix`, `evidence`, and `packages` / `topic` when they apply.
- Limit: 10 drafts a day. If a draft still waits, pass its `id` to replace it.
- If the MCP tools are not available in the session, say so in the final
  report and list the lessons that still need a draft.
- In the final report, include the list of drafts created (title, id, state)
  from `my_lesson_drafts`. Publishing a draft is done by the user on
  upfork.dev/developer/lessons; do not try to publish it.

## Done means
1. `pnpm typecheck` → exit 0
2. `pnpm lint` → exit 0 with **zero** errors and **zero** warnings
3. `KARVAN_MOCK_INSTANT=1 pnpm test:run` → all tests pass (add unit tests for
   new logic such as pricing/refund calculator, points, wishlist persistence)
4. `pnpm build` → exit 0
5. `PORT=3005 pnpm start` + `QA_BASE="http://localhost:3005" node
   scripts/qa-phase6.mjs` → every check clean
6. `PLAN.md`, `docs/HANDOVER.md`, `docs/DECISIONS.md`, `docs/LESSONS.md` updated
7. Final report: what you built, the exact check outputs, screenshots reviewed,
   gaps/deferred items, and the list of lessons added.

**Do not commit or push.** Leave the working tree ready for the leader's review.
