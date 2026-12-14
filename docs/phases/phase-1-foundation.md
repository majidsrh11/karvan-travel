# Phase 1 — Foundation

You are building the foundation of **Karvan**. Read `.github/copilot-instructions.md`,
`docs/BRIEF.md` (§2, §3, §4, §5, §13, §14), `docs/DECISIONS.md`, `docs/STACK.md`,
`docs/LESSONS.md`, and `PLAN.md` ("Phase 1 — Foundation") before writing code.

Project folder: `C:\majid\Karvan\karvan-travel`. pnpm only.

## What already exists (from Phase 0)
- Next.js 16.5.1 App Router in `src/app`, React 19.3.1, TypeScript 5, Tailwind v4
  (`@tailwindcss/turbopack` loader wired in `next.config.ts`).
- `src/config/routes.ts` — the single route registry. **Use it**, do not duplicate
  route lists anywhere.
- `src/lib/cn.ts` + its test, Vitest 3.2 + Testing Library, scripts in `package.json`:
  `dev`, `build`, `lint`, `typecheck`, `test:run`, `verify`.
- `docs/LESSONS.md` (read L-004: pnpm blocks build scripts — approve with
  `pnpm approve-builds <pkg> --yes`), `docs/DECISIONS.md` (D-005, D-006).
- A placeholder palette in `src/app/globals.css` and a temporary `dir="rtl"`
  root layout — **both are to be replaced** in this phase.

## Deliverables

### 1. Locale-rooted app structure + i18n
- Install `next-intl@4.17.3` and wire it the documented Next 16 App Router way:
  `src/i18n/routing.ts`, `src/i18n/request.ts`, `src/middleware.ts` (or the
  `proxy.ts` equivalent if Next 16 renamed it — check the docs, don't guess),
  `messages/en.json`, `messages/fa.json`.
- Move the app under `src/app/[locale]/` with the `(site)` route group.
  `en` is the default locale, `fa` is RTL. `localePrefix: "as-needed"` is
  preferred so `/` is English and `/fa` is Persian — verify it works.
- `generateStaticParams` for the locales; `lang` and `dir` on `<html>` per locale.
- A `LocaleSwitcher` that preserves the current pathname and query string.
- One **sample** page inside `(site)` (the placeholder home is enough) that reads
  a translated string from `useTranslations`/`getTranslations` and renders
  correctly in both `en` and `fa` — proves the pipeline.

### 2. Design tokens — "Silk Road Modern" (brief §5.1)
- Create `src/styles/globals.css` (mirror it to where `layout.tsx` imports from;
  if the app imports `src/app/globals.css`, replace that file's content with an
  `@import "../../styles/globals.css";` or move the import — your call, write it down).
- Tokens in **OKLCH** with the hex anchor in a comment, using semantic names only:
  `background, card, popover, muted, foreground, muted-foreground, border, input,
  primary, primary-foreground, primary-soft, accent, accent-foreground, highlight,
  lapis, success, warning, destructive, info, night, ring`.
  Light present exactly as brief §5.1; dark ("Desert Night") the same tokens under
  `.dark`.
- Chart palette: turquoise, saffron, lapis, pomegranate, sage `#7FA77A`, clay `#B07A4F`.
- Shapes: base radius 14px, card 20px, media 24px, input/button 12px; elevation
  tokens `shadow-xs…xl`; utilities `.grain`, `.topo`, `.ticket` (perforation mask).
- `tailwindcss` v4 `@theme` so `bg-primary`, `text-muted-foreground` etc. work.

### 3. Six theme presets (brief §5.1)
`src/styles/themes/*.css` — Firouzeh (default), Lapis & Gold, Sahara, Fjord,
Jungle, Noir Luxe. Each overrides the tokens for light + dark. A `data-theme`
attribute on `<html>` (or a class — pick one and document it) selects the preset.
**Verify by rendering the same sample block under all six.**

### 4. Fonts + dark mode (brief §5.2)
- `next/font`: Instrument Serif (display, incl. italic), Geist (UI), Geist Mono,
  Vazirmatn (Persian). Wire them to CSS variables; `fa` uses Vazirmatn for both
  display and body with heavier headings.
- Fluid type scale with `clamp()` as in the brief; `tabular-nums` for numbers,
  `text-wrap: balance` on headings.
- Dark mode: class strategy, `next-themes` (install it) with `attribute="class"`,
  no flash, respects system, plus a toggle button that works.
  Note: `next-themes` + a `data-theme` preset means two attributes on `<html>`; make
  them coexist (e.g. preset via `data-theme`, dark via `.dark`).

### 5. Motion primitives + reduced motion
`src/components/motion/` — a small set of reusable pieces you will actually use
later: `Reveal` (fade + 12px rise, once, `whileInView`), `Stagger`, `CountUp`,
`RouteLine` (decorative animated dashed arc), and a `usePrefersReducedMotion` hook.
Use `motion@15.0.2` (`motion/react`). Every one must degrade to no animation
under `prefers-reduced-motion`. Import/usage must be tree-shakeable (client
components only).

### 6. shadcn/ui with Base UI
- Initialise shadcn/ui the 2026 way (Base UI primitives) via its CLI and confirm
  which packages it installs; then **restyle to the Karvan tokens** (not default
  shadcn). At minimum bring in and restyle: Button, Input, Label, Textarea,
  Select, Checkbox, RadioGroup, Switch, Badge, Card, Tabs, Accordion, Dialog,
  Sheet, Popover, DropdownMenu, Tooltip, Avatar, Separator, Skeleton, Progress,
  Sonner (toast).
- Every interactive component covers the states in brief §5.6 (default, hover,
  focus-visible, active, selected, disabled, loading, error, empty, success).
- If the Base UI shadcn setup conflicts with Tailwind v4 here, fix it and record
  exactly what you did — that is a lesson.

### 7. Brand
- `src/components/brand/logo.tsx` — original SVG wordmark + a monogram "K formed
  by a route line with a waypoint dot"; variants `full | mark | mono | inverted`.
  Draw it yourself, it must look deliberate, not a placeholder.
- `src/app/icon.svg` or generated favicon set, `apple-touch-icon`, PWA manifest
  (`src/app/manifest.ts`). A dynamic OG image route via `next/og`
  (`src/app/api/og/route.tsx` or `opengraph-image.tsx`) that renders route title
  + logo.

### 8. `/design-system` page
A real, good-looking style-guide route (in the registry already as
`/design-system`): tokens, the type scale, all button variants + states, inputs,
cards, badges, tabs/accordion, one chart sample, one motion sample, the six presets
switcher, and an LTR↔RTL preview. This page sells the template — make it beautiful.
It must be reachable at `/design-system` and `/fa/design-system`.

### 9. Tests
- Vitest tests for: the token/preset selection helper (if you write one), the
  logo renders all variants, LocaleSwitcher preserves pathname+query, the
  `/design-system` page renders its section headings in both locales (can be a
  light render test). Keep the existing `cn.test.ts` green.
- Do not add a test runner other than Vitest 3.2.

## Definition of done (all must exit 0)
```powershell
pnpm typecheck
pnpm lint
pnpm test:run
pnpm build
```
Then start the dev server, open `/design-system` and `/fa/design-system` and the
sample home with Playwright (install `playwright` + chromium if not yet present:
`pnpm add -D playwright` then `pnpm exec playwright install chromium`), screenshot
1440px light/dark and 390px in both locales into `.cache/qa/phase-1/`, **open
the screenshots and look at them**, fix overflow/RTL/contrast problems, re-shoot.
Stop the dev server afterwards and confirm the port is free.

Then update `PLAN.md` (tick the Phase 1 boxes you truly finished), append every
lesson to `docs/LESSONS.md`, append decisions to `docs/DECISIONS.md`, and write
your report. **Do not commit or push.**

## Known traps (from Phase 0)
- pnpm 12 blocks postinstall scripts → `pnpm approve-builds <pkg> --yes`
  (you will hit this again when `sharp` or `playwright` or shadcn adds binaries).
- Network here is slow (npm `Request took 46000ms`): batch installs, do not
  panic-retry, and prefer `pnpm add` of several packages in one call.
- Next 16 renamed `middleware.ts` to `proxy.ts` in some versions — check the
  installed next-intl docs / Next docs, don't assume the old name.
