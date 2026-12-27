# Phase 7 — Ops console ("Karvan Ops") `/admin`

Source: `docs/BRIEF.md` §10 (shell, routes, dashboard, modules) and §12 row list.
Status: not started. Write this brief before building (per handover).

## Goal
Build the operator console at `/admin`: shell, dashboard, then modules in the order in §1
below. Every route in §10.2 of the brief, populated with mock data, EN + FA, light + dark,
mobile → desktop, passing the same checks as Phase 6.

## 1. Build order (do not reorder)
1. Shared DataTable, forms, charts (§12 primitives) — once, reused everywhere.
2. Admin shell (§10.1): sidebar (collapsible icon rail, resizable, persisted), top bar
   (breadcrumbs, ⌘K global search, quick create, date-range picker, notifications, theme/
   locale/density, avatar menu), keyboard shortcuts dialog (`?`), page header pattern.
3. Dashboard `/admin` (§10.3): 6 KPI cards, revenue/bookings combo chart, departures this
   week, booking pipeline donut, conversion funnel, top destinations bubble map + list,
   top tours table, occupancy heatmap, action center, channel performance, recent activity
   + team on duty. Widgets: refresh/view-report/hide menus, skeletons, empty/error states,
   drag-to-rearrange persisted.
4. Modules: bookings → departures → tours builder → customers → finance → promotions →
   leads → reviews/support → suppliers/guides/agents → content → reports → settings.
5. Parallelize independent modules only after shared DataTable/forms/charts are done.

## 2. Routes (§10.2) — 65 routes, all must resolve
Overview: `/admin`, `/admin/reports`
Operations: bookings (list/calendar/board/new/[ref]/[ref]/edit), departures
(list/calendar/[id]), leads (list/[id])
Catalog: tours (list/new/[id]/[id]/edit), destinations (list/[id]), extras, stays
Customers: customers (list/[id]/segments), reviews, support (list/[ticket])
Partners: suppliers (list/[id]), guides, agents
Marketing: promotions (list/new), gift-cards, referrals, banners
Finance: payments, refunds, invoices (list/new/[id]), payouts, finance/reports
Content: content/journal (list/[id]), pages, faqs, media
Settings (16): general, branding, localization, booking-rules, payments, taxes,
notifications, email-templates (+[id]), team, roles, integrations, api, audit-log,
billing, profile, security.

## 3. Shell requirements (§10.1)
- RTL-perfect, dark mode first-class, responsive down to tablet (card layouts for tables
  on mobile).
- Sidebar: workspace switcher "Karvan Journeys — Istanbul office"; bottom "View live site"
  card with thumbnail, help, what's new, user card with role.
- Top bar global search ⌘K across bookings/customers/tours/invoices with type filters +
  recent items.
- Quick create (+): booking, tour, customer, coupon, invoice.
- Date-range context picker applies to analytics pages.
- Notifications tabs All/Mentions/System with actionable items ("Approve refund").

## 4. Data needs
- Admin session role: `session.role === "admin"` (see src/lib/auth). Gate client-side like
  account shell; wrong role shows gate with link to /admin only for admins.
- Reuse seeded db: bookings, departures, tours, customers, leads, reviews, support threads,
  payments/refunds, suppliers, guides, agents, content, audit events.
- Overlay persistence: admin mutations (status changes, refunds, notes) must persist via
  localStorage overlay pattern (L-040) so they survive navigation.
- Demo admin credentials must match seed (L-037): read from seed, never type by hand.

## 5. Conventions to follow
- Server `page.tsx` calls `setRequestLocale`; client views gated by useSyncExternalStore
  hydration guard (no QueryProvider). Custom `useAccountQuery`-style hook for admin.
- Layouts read no params/headers/translations (L-020); pages call setRequestLocale.
- Dynamic routes return real seeded slugs in generateStaticParams (L-026).
- Pages reading searchParams need `export const instant = false` (L-027).
- No `Date.now()`/`Math.random()` in render or default params (L-021/L-022/L-024/L-028).
- Grids start with `grid-cols-1` + `min-w-0` on cards (L-045).
- Zod enums declared above first schema using them (L-039).
- Every status/enum value needs its next-intl key in both locales before QA (L-048).
- i18n namespaces: add `admin.*` to messages/en.admin.json + messages/fa.admin.json and
  merge in src/i18n/request.ts (mirror account pattern).

## 6. Done checks (same as Phase 6)
- pnpm typecheck (0 errors)
- pnpm lint (0 errors, 0 warnings)
- KARVAN_MOCK_INSTANT=1 pnpm test:run
- pnpm build (all routes prerender)
- PORT=3005 pnpm start + QA_BASE=http://localhost:3005 node scripts/qa-phase7.mjs
  (to be written: admin routes x2 locales, flows for booking create, departure manifest,
  tour builder, refund approval, lead proposal).

## 7. Lessons to read before starting
L-005, L-006, L-008, L-020, L-021, L-022, L-024, L-026, L-027, L-028, L-031,
L-032, L-037, L-039, L-040, L-042, L-043, L-045, L-046, L-048.

## 8. First task
Admin shell + dashboard. Then bookings module. Stop and verify build + lint before
adding the next module.
