# Karvan — Customization guide

How to make this template yours: brand, colours, fonts, languages, content,
images, demo data, and a real backend. Every path below is real in this repo.

## 1. Brand and logo

- `src/components/brand/logo.tsx` — the monogram and wordmark. Variants:
  `full`, `mark`, `mono`, `inverted`. The mark is a stylised K drawn as a route
  line with a waypoint dot (original SVG).
- `src/app/icon.svg` — favicon. The App Router links it automatically (L-010).
  Replace it together with `public/icons/*` if you change the mark.
- `src/app/manifest.ts` — PWA name, colours and icons.
- `src/app/opengraph-image.tsx` — the dynamic OG image.
- Site name and meta copy: `messages/en.json` and `messages/fa.json` under
  `meta`; `NEXT_PUBLIC_SITE_URL` in `.env.local` sets the canonical base.

## 2. Colours and theme presets

All tokens live in `src/styles/globals.css` as Tailwind v4 `@theme` variables
in OKLCH, with a light and a `.dark` block. Components use semantic classes
(`bg-primary`, `text-muted-foreground`, `border-border`) — never raw hex.

Six presets are declared in `src/config/themes.ts` (slug, label key, swatch)
and styled with `[data-theme="<slug>"]` blocks in `globals.css`:

| Slug | Name | Character |
|---|---|---|
| `firouzeh` | Firouzeh | Persian turquoise + saffron (default) |
| `lapis` | Lapis & Gold | deep blue + gold |
| `sahara` | Sahara | terracotta + sand |
| `fjord` | Fjord | glacier blue + ice |
| `jungle` | Jungle | emerald + lime |
| `noir` | Noir Luxe | near-black + champagne |

To add a preset: add an entry to `THEME_PRESETS` (with a swatch and a
`presets.<slug>` message key in both locales), add the light and dark token
blocks to `globals.css`, and the theme customizer / Demo Navigator will list it
automatically. Dark mode uses the `.dark` class (`next-themes`); presets use the
separate `data-theme` attribute so the two never overwrite each other (D-008).

## 3. Typography

Loaded with `next/font` in `src/app/[locale]/layout.tsx`:

- **Instrument Serif** — display headlines and big marketing numbers.
- **Geist** — UI and body (variable).
- **Geist Mono** — refs, codes, invoice numbers, tabular figures.
- **Vazirmatn** — every Persian string; the `fa` locale switches the font stack
  in `globals.css`.

To swap a font, change the import and CSS variable in the layout and update the
`font-display` / `font-sans` / `font-mono` rules in `globals.css`. Keep Latin
and Persian families separate; Persian must not inherit a Latin tracking value.

## 4. Locales and RTL

- `src/i18n/routing.ts` — `locales`, `defaultLocale`, `localeDirection`.
  `en` has no prefix, `fa` lives under `/fa`.
- `src/i18n/request.ts` — loads and deep-merges the message files:
  `messages/<locale>.json`, `.shell.json`, `.home.json`, `.pages.json`,
  `.checkout.json`, `.auth.json`, `.forms.json`, `.system.json`,
  `.account.json`, `.admin.json`.
- `src/components/theme/locale-switcher.tsx` — switches locale and keeps the
  current route.
- Use `Link`, `useRouter` and `redirect` from `src/i18n/navigation.ts` so the
  locale prefix is preserved. Do not hard-code `<a href="/...">` in client
  components (the settings tab bar was fixed for this in Phase 8).
- Direction is set on `<html dir>`; use logical utilities (`ms-*`, `me-*`,
  `ps-*`, `start-*`, `text-start`, `rtl:rotate-180` on arrows). Do not mirror
  the page with `transform`.

### Adding a language (for example Arabic)

1. Add `"ar"` to `locales` and `localeDirection` in `src/i18n/routing.ts`.
2. Copy `messages/en*.json` to `messages/ar*.json` and translate the values.
   Keep every key: a missing key renders as raw text and is logged as
   `MISSING_MESSAGE` only when that data renders (L-031, L-065).
3. Add the locale to any page that lists locales (`generateStaticParams`,
   metadata alternates) and to the currency default if needed.
4. Run `pnpm build` and check stderr for `MISSING_MESSAGE` (L-067), then run
   `pnpm qa:a11y` and `pnpm qa:links`.

## 5. Content and demo data

- Seeded database: `src/lib/mock/` (fixed faker seed, relative dates). Hand-
  written flagship tours, destinations, journal posts and FAQs live there too.
- Schemas: `src/lib/schemas/` — zod is the single source of types.
- Demo tables and view models: `src/lib/mock/build-*.ts` compute every admin
  figure from the seed, never from hard-coded numbers.
- Browser persistence: mutations write to `localStorage` overlays through
  `src/lib/mock/local-overlay.ts`. **Reset demo data** in the Demo Navigator
  clears them. Demo accounts are declared in `src/lib/auth/validation.ts`
  (`DEMO_ACCOUNTS`); the login page's demo chips fill them in.
- Add a tour by hand: add the seed entry in the mock db or use the admin tour
  builder (`/admin/tours/new`). Add a destination/extra/stay through the admin
  catalog dialogs.

## 6. Images

- `scripts/images/manifest.ts` builds the slot list from the seed (267 slots).
- `pnpm images:fetch` → `images:build` → `images:sheets` (see
  `docs/IMAGES.md`). The lock file is `scripts/images/images.lock.json`.
- Component wrapper: `src/components/media/karvan-image.tsx` (blur
  placeholder, dominant colour, focal point, alt text from the manifest).
- To replace a photo: drop your optimized `.avif` and `.webp` into
  `public/images/` under the same slot id, update the entry in
  `scripts/images/images.lock.json` and `src/lib/mock/image-meta.json`, then
  regenerate credits with `pnpm exec tsx scripts/images/credits.ts`.
- Missing slots render the branded placeholder on purpose (D-011, D-019).

## 7. Connecting a real API

Components always call `api` from `src/lib/api/client.ts`.

- Set `NEXT_PUBLIC_API_BASE_URL` to switch from `mockApi` to `httpAdapter`.
- `src/lib/api/http-adapter.ts` already implements the public catalogue,
  bookings, leads, journal, guides and customers over `fetch`.
- Traveler-area and admin namespaces throw a clear "not implemented" error from
  `unavailableNamespace<T>()` until you fill them in. The types in
  `src/lib/api/types.ts` are the contract.
- The mock network wrapper (`src/lib/api/mock-network.ts`) adds 150–600 ms
  latency and a seeded error rate; it is only applied to the mock adapter.
  `KARVAN_MOCK_INSTANT=1` disables the delay for tests.

## 8. Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Real API base URL; unset uses the mock adapter |
| `NEXT_PUBLIC_DEMO_MODE` | `false` hides the Demo Navigator |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata and OG images |
| `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY` | Optional image providers |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Reserved for a MapLibre style URL |
| `KARVAN_MOCK_INSTANT` | `1` removes mock latency (tests) |

## 9. Routes, navigation and admin permissions

- `src/config/routes.ts` is the single route registry. It feeds the Demo
  Navigator, `/sitemap`, `sitemap.ts` and the QA scripts. Add a route there and
  create the matching page folder; otherwise `qa:links` reports a 404 (L-066).
- `src/components/site/nav-config.ts` builds the header mega menus.
- Admin shell readiness is controlled by `READY_PATHS` and the role check in
  `src/components/admin/admin-shell.tsx`.
- Admin settings live in `src/lib/mock/build-admin-ops.ts` (sections and
  fields) and `src/components/admin/ops-reports-settings.tsx`.

## 10. QA scripts

Start a production server first: `pnpm build`, then `PORT=3005 pnpm start`.

```bash
QA_BASE=http://localhost:3005 pnpm qa:screens   # screenshots, contact sheets, 16 marketing shots
QA_BASE=http://localhost:3005 pnpm qa:a11y      # axe on every route, fails serious/critical
QA_BASE=http://localhost:3005 pnpm qa:links     # 404s, href="#", console errors, link targets
```

All three use the installed Chrome channel (`chrome`); set `QA_CHANNEL=msedge`
or another channel to change it. Outputs: `.cache/qa/screens/`,
`.cache/qa/sheets/` (labeled PNG contact sheets), `.cache/qa/*.json`,
`marketing/screenshots/`. `qa:a11y` loads the `axe-core` copy already present
in `node_modules/.pnpm` (L-068); if you add a direct dependency, the script
finds it too.

## 11. Stripe-like payments, PDFs and maps (known limits)

The checkout payment step is a realistic mock (card preview, PayPal/Apple Pay/
Google Pay buttons, bank transfer, USDT, pay-in-3). It never charges a card.
The itinerary/voucher/invoice "downloads" produce print-ready documents for the
browser's print-to-PDF; a branded `@react-pdf/renderer` route is not part of
this build (D-021). Maps draw real markers and route geometry over a styled
panel; MapLibre tiles are not wired (D-020). See `docs/HANDOVER.md` for the
honest gap list.
