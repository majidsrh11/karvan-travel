# Karvan — Lessons log

Every session that works on this project appends what it **actually discovered**
while building, in the shape below. These entries become the UpFork lesson
library and the articles written about this product, so they must be precise,
verifiable and free of guesses.

## Rules for entries

1. **Only what surprised you.** A lesson is something you did not know before
   this build: a behaviour that contradicted the docs, a fix that only worked
   one way, a version-specific trap, a design decision that measurably changed
   the result. "I installed Next.js" is not a lesson.
2. **Never a guess.** If you did not verify it by running it, leave it out or
   mark it `unverified` in `Evidence` and say what is missing.
3. **Exact text.** Paste the real error message, the real command, the real
   version numbers. Paraphrased errors cannot be searched by the next person.
4. **One lesson per entry**, stated so that it is useful to someone with a
   different project: package + version + what to do.
5. **Append only.** Do not edit an older entry; if it stops being true, add a
   new entry that names the old one and says what changed.

## Template

```md
### L-<n> · <one line, imperative: the rule>
- **Kind:** newer | not-in-docs | my-mistake | tools
- **Assumed:** what you expected before trying.
- **Happened:** what actually occurred, with the exact error text or output.
- **Why:** the mechanism, as far as you verified it.
- **Fix:** the smallest change that worked.
- **Evidence:** the command you ran and what it printed, plus package versions.
- **Scope:** which phases/files this applies to.
```

---

## Phase 0

### L-001 · `corepack enable pnpm` fails with EPERM on a protected Node install
- **Kind:** tools
- **Assumed:** `corepack enable pnpm` would place a `pnpm` shim on PATH.
- **Happened:** `Internal Error: EPERM: operation not permitted, open 'C:\Program Files\nodejs\pnpm'`.
- **Why:** corepack writes the shim next to `node.exe`; on Windows that lives in
  `C:\Program Files\nodejs`, which needs elevation. The user-level `npm prefix`
  (`C:\Users\<user>\AppData\Roaming\npm`) is writable without it.
- **Fix:** `npm install -g pnpm` (installs into the user prefix, which `npm`
  already puts on PATH), instead of corepack.
- **Evidence:** `corepack enable pnpm` → EPERM; `npm install -g pnpm --no-audit --no-fund`
  → `added 2 packages`; `pnpm -v` → `12.29.0`. Node v24.20.0, npm 11.19.0.
- **Scope:** any Windows machine, all phases.

### L-002 · `create-next-app` can half-succeed: files written, `node_modules` broken
- **Kind:** my-mistake
- **Assumed:** a failed `create-next-app` leaves nothing behind, so the folder
  would be empty on retry.
- **Happened:** the run aborted with `npm error code ECONNRESET` after writing
  every project file but before finishing `npm install`; the left-over
  `node_modules` then made the next install fail too.
- **Why:** the generator writes the template first and installs second; its own
  cleanup of `node_modules` hit `EPERM` on Windows and left a partial tree.
- **Fix:** after a failed scaffold, check what exists (`Get-ChildItem`) and run
  `npm install` in place rather than deleting and re-scaffolding; delete
  `node_modules` only if the directory listing itself fails.
- **Evidence:** `npx create-next-app@latest .` → ECONNRESET after 9m48s; folder
  listing showed all config files plus a partial `node_modules`; plain
  `npm install --no-audit --no-fund` → `added 348 packages in 6m`.
- **Scope:** scaffolding, CI bootstrap.

### L-003 · `git add -A` picks up a stray nested repository
- **Kind:** my-mistake
- **Assumed:** `git add -A` in a fresh project would only add project files.
- **Happened:** git refused with `adding embedded git repository: karvan-travel`
  and staged a gitlink, because an empty directory of that name existed in the
  project root.
- **Why:** any directory containing `.git` (or a `gitlink` written by an earlier
  add) is treated as a submodule, not as files.
- **Fix:** `git rm --cached -f karvan-travel` to drop the gitlink from the index,
  then remove the empty directory. `git rm --cached` alone fails with
  "has staged content different from both the file and the HEAD".
- **Evidence:** `git add -A` → `warning: adding embedded git repository`;
  `git rm --cached karvan-travel` → error; `git rm --cached -f karvan-travel`
  → `rm 'karvan-travel'`; `git status --short` clean afterwards.
- **Scope:** repo hygiene, every phase's commit step.

### L-004 · pnpm 12 stops a plain `pnpm install` when a dependency has a postinstall script
- **Kind:** newer
- **Assumed:** after switching the project from npm to pnpm, `pnpm install`
  would finish like it does on npm.
- **Happened:** the install ended with
  `× installing dependencies ╰─▶ Ignored build scripts: esbuild@0.28.2`
  and `node_modules` was left incomplete (no usable `.bin`).
- **Why:** pnpm 12 blocks lifecycle scripts by default for supply-chain safety
  and records the approval in `pnpm-workspace.yaml` under `allowBuilds`.
- **Fix:** approve the one package explicitly: `pnpm approve-builds esbuild --yes`
  (or list it ahead of time in `pnpm-workspace.yaml`). It writes
  `allowBuilds:\n  esbuild: true` and the next `pnpm install` succeeds.
- **Evidence:** `pnpm install` → ERR_PNPM_IGNORED_BUILDS; `pnpm approve-builds
  esbuild --yes` → `.../esbuild postinstall: Done`, `Already up to date`;
  `pnpm test:run` → 3 passed; `pnpm build` → Compiled successfully. pnpm 12.29.0,
  Node v24.20.0.
- **Scope:** every `pnpm install`, CI, Phase 1+ when `sharp` is added
  (`sharp` also has a postinstall script — approve it the same way).


### L-005 · `@base-ui-components/react` is deprecated — the package is now `@base-ui/react`
- **Kind:** newer
- **Assumed:** the scoped package `@base-ui-components/react@1.0.0-rc.0`
  (`npm view` latest) was the Base UI to use for shadcn-style primitives.
- **Happened:** pnpm printed
  `✗ 2 packages are deprecated: @base-ui-components/react@1.0.0-rc.0 and @base-ui-components/utils@0.2.2`,
  and `pnpm view @base-ui-components/react deprecated` answered
  `Package was renamed to @base-ui/react`. The stable new name is 1.9.0.
- **Why:** MUI moved Base UI out of the `-components` name; the old scope is a
  release-candidate tombstone.
- **Fix:** `pnpm remove @base-ui-components/react && pnpm add @base-ui/react@1.9.0`;
  import from `@base-ui/react/<part>` (e.g. `@base-ui/react/checkbox`,
  `@base-ui/react/tabs`, `@base-ui/react/dialog`). The part namespace is the
  PascalCase export `Checkbox`, `Tabs`, `Dialog`, `Accordion`, `Switch`,
  `Tooltip`, `Menu`, `Select`, `Progress`, `Popover`, `Separator`, and each has
  `.Root`, `.Trigger`, `.Popup`, `.Panel`, etc.
- **Evidence:** the two pnpm outputs above; `pnpm view @base-ui/react version`
  → `1.9.0`; `pnpm typecheck` clean after the swap.
- **Scope:** Phase 1+, every UI primitive in `src/components/ui/`.

### L-006 · Next 16 generates `PageProps`/`LayoutProps` only in `.next/types`, so `tsc` fails on a clean checkout
- **Kind:** not-in-docs
- **Assumed:** `tsc --noEmit` on its own is a valid typecheck script.
- **Happened:** after deleting `.next` and moving the app under `[locale]`,
  `tsc` failed with `error TS2304: Cannot find name 'PageProps'` and
  `error TS2304: Cannot find name 'LayoutProps'`, and stale types produced
  `Type '"/[locale]"' does not satisfy the constraint '"/"'`.
- **Why:** Next 16 writes global `PageProps<'/route'>` / `LayoutProps<'/route'>`
  helpers into `.next/types` during `next build` (and `next typegen`). If
  `.next` is missing or stale, `tsc` sees either nothing or the previous route
  tree.
- **Fix:** run typegen first: `"typecheck": "next typegen && tsc --noEmit"`.
  `next typegen` regenerates the route types in ~2s without a full build, and
  deleting `.next` is then safe.
- **Evidence:** `pnpm typecheck` → `Generating route types... ✓ Types generated
  successfully`, exit 0; the same command without typegen → the two TS2304
  errors. Next.js 16.5.1.
- **Scope:** every phase; CI and new checkouts must use the script, not bare `tsc`.

### L-007 · Tailwind v4 `@utility` rejects an empty body with a cryptic Node error
- **Kind:** newer
- **Assumed:** a placeholder `@utility grain-after {}` was harmless while the
  real rule lived in plain CSS.
- **Happened:** `pnpm build` failed inside Tailwind's `lib.js` with
  `` Error: `@utility grain-after` is empty. Utilities should include at least one property. ``,
  surfaced through Turbopack as `Error evaluating Node.js code`.
- **Why:** Tailwind v4 parses every `@utility` eagerly and throws on an empty
  declaration rather than ignoring it.
- **Fix:** delete the empty `@utility` block; keep `.grain::after` as ordinary
  CSS (custom utilities that are only a `position: relative` are fine). If you
  need a variant, give `@utility` at least one declaration.
- **Evidence:** `pnpm build` after adding the empty block → the error above;
  after removing it → `✓ Compiled successfully`. tailwindcss 4.3.3,
  @tailwindcss/turbopack 4.3.3.
- **Scope:** `src/styles/globals.css` and any phase that adds token utilities.

### L-008 · React Compiler lint bans `setState` in an effect body — three patterns that fixed it here
- **Kind:** not-in-docs
- **Assumed:** the common `useEffect(() => setMounted(true), [])` mount guard
  and `useState(reduced ? to : 0)` + effect sync were fine.
- **Happened:** `pnpm lint` failed with
  `react-hooks/set-state-in-effect: Calling setState synchronously within an
  effect can trigger cascading renders` in three files.
- **Why:** the React Compiler lint rule treats a synchronous `setState` in an
  effect as a cascading-render smell; it is an error in this config.
- **Fix:** (1) `ThemeToggle`: render both icons and let CSS pick with
  `dark:block` / `dark:hidden` — no mounted state, and the first click works.
  (2) `ThemePresetProvider`: read `localStorage` through `useSyncExternalStore`
  with a custom event, so the effect only writes `data-theme` to the DOM.
  (3) `CountUp`: keep a separate `animated` state updated inside the rAF
  callback and derive `value = reduced ? to : animated`, no synchronous setState.
- **Evidence:** the three lint errors; after the rewrite `pnpm lint` exit 0 and
  `pnpm exec tsc --noEmit` exit 0. eslint 10.17.0, eslint-config-next 16.5.1.
- **Scope:** all client components; especially anything that syncs to
  localStorage or `prefers-reduced-motion`.

### L-009 · Playwright `chromium install` timed out on a slow link — use the system Chrome channel
- **Kind:** tools
- **Assumed:** `pnpm exec playwright install chromium` would finish in a minute.
- **Happened:** the command was killed after 10 min at 600000 ms with only
  `.links` and `__dirlock` in `%LOCALAPPDATA%\ms-playwright`, so no browser
  binary existed. Edge and Chrome are already installed on this machine
  (`C:\Program Files\Google\Chrome\Application\chrome.exe`).
- **Why:** the Chromium download (~150 MB) was far slower than the command
  timeout allowed; the system browser needs no download.
- **Fix:** launch with `chromium.launch({ channel: "chrome" })` (or `"msedge"`),
  which Playwright supports and which uses the installed browser.
- **Evidence:** `Test-Path` on the Chrome and Edge executables → `True`;
  `scripts/qa-phase1.mts` with `channel: "chrome"` captured 10 screenshots and
  reported zero console errors and zero horizontal overflow. playwright 1.66.0.
- **Scope:** all phases' screenshot QA; `pnpm qa:screens` should accept a
  `QA_CHANNEL` env or default to `chrome` on Windows.

### L-010 · A missing `app/icon.svg` makes every Chromium page log a `/favicon.ico` 404
- **Kind:** not-in-docs
- **Assumed:** a favicon in `public/icon.svg` plus `manifest.ts` was enough, and
  that the favicon had to live in `public/`.
- **Happened:** the first QA run logged
  `Failed to load resource: the server responded with a status of 404 (Not Found)`
  on the home page only, while `/favicon.ico` returned 404 and `/icon.svg`
  returned 200. After the move the `<head>` contained
  `rel="icon" href="/icon.svg?..."`.
- **Why:** Chrome requests `/favicon.ico` implicitly when no icon link is in
  the document; Next's App Router file convention `src/app/icon.svg` is what
  emits that link. A file in `public/` alone is not linked.
- **Fix:** move the file to `src/app/icon.svg` (delete the `public/` copy);
  Next serves it and injects the `<link rel="icon">`, and the console 404 goes
  away. A real `.ico` in `src/app/favicon.ico` also works.
- **Evidence:** `WebRequest /favicon.ico` → 404 before; after the move, the QA
  run reports `errors: []` for all 10 targets. Next.js 16.5.1.
- **Scope:** any app with a Playwright console check; all phases' QA.

### L-011 · `next-intl` 4 uses `requestLocale` and ships `proxy.ts`-compatible middleware
- **Kind:** newer
- **Assumed:** `getRequestConfig` would read `locale` directly and that Next 16
  no longer recognised `middleware.ts`.
- **Happened:** the `next-intl` typings show `getRequestConfig(params)` with
  `requestLocale: Promise<string | undefined>` (and `locale` documented as
  deprecated in favour of `next/root-params`); Next 16.5.1 still defines both
  `MIDDLEWARE_FILENAME = 'middleware'` and `PROXY_FILENAME = 'proxy'` in
  `next/dist/lib/constants.js`, and the build lists `ƒ Proxy (Middleware)`.
- **Why:** Next 16 renamed the convention to `proxy.ts` but kept
  `middleware.ts` working; next-intl's `middleware` entry still returns the
  same `(request: NextRequest) => NextResponse`.
- **Fix:** in `src/i18n/request.ts` validate the awaited `requestLocale` with
  `hasLocale(routing.locales, requested)` before loading messages; put the
  handler in `src/proxy.ts` with `export default createMiddleware(routing)` and
  a `matcher` that skips `api`, `_next`, `_vercel` and file extensions. Wire the
  plugin in `next.config.ts`: `withNextIntl(nextConfig)` with
  `./src/i18n/request.ts`. `localePrefix: "as-needed"` yields `/` for English
  and `/fa` for Persian.
- **Evidence:** `next-intl` 4.17.3 `dist/.../getRequestConfig.d.ts` and
  `next/dist/lib/constants.js` lines 295–298; `pnpm build` lists
  `/[locale]` and `/en` `/fa` as static, `ƒ Proxy (Middleware)` present.
- **Scope:** Phase 1 onward, every route under `[locale]`.

### L-012 · `tsx` runs this project as CJS, so a script cannot use top-level `await`
- **Kind:** not-in-docs
- **Assumed:** any script executed by `pnpm exec tsx` could `await` at module scope.
- **Happened:** `pnpm exec tsx scripts/images/credits.ts` failed with
  `Transform failed with 2 errors: ... Top-level await is currently not supported with the "cjs" output format`.
- **Why:** `package.json` has no `"type": "module"`, so tsx/esbuild emits CJS, and
  top-level await is ESM-only.
- **Fix:** wrap the body in `async function main() { ... }` and end with
  `main().catch((error) => { console.error(error); process.exit(1); });`.
- **Evidence:** the error above; the same file wrote 31 credits after the wrap.
  tsx 4.23.16.
- **Scope:** every script in `scripts/**`.

### L-013 · Image search matches concrete place names and fails on mood phrases
- **Kind:** not-in-docs
- **Assumed:** "Silk Road desert caravan dunes golden hour" would find better
  photography than a bare place name.
- **Happened:** Openverse returned `count=2` (both unusable) for that query, while
  "Isfahan Naqsh-e Jahan Square" returned 210 and "Kyoto Fushimi Inari torii" 240.
  Wikimedia answered `Search is currently too busy. Please try again later.` for
  every variant, so the fallback provider was unavailable this phase.
- **Why:** the aggregators index titles and tags, which for travel photos are the
  landmark's name; poetic adjectives are not in the metadata.
- **Fix:** write manifest queries as concrete place names. Documented in
  `docs/IMAGES.md`.
- **Evidence:** probe output (`desert dunes camel caravan → count=2`;
  `Isfahan Naqsh-e Jahan Square → count=210`; `wikimedia: none`) and 31 slots
  filled after rewriting the queries.
- **Scope:** `scripts/images/manifest.ts`, all image phases.

### L-014 · A relevance gate must judge each candidate against the query that found it
- **Kind:** my-mistake
- **Assumed:** passing the slot's primary query to the gate was right for every
  candidate, including ones returned by `fallbackQueries`.
- **Happened:** `hero-6`, `dest-kyoto-1` and `dest-kyoto-4` stayed unfilled while
  the log showed off-topic rejections — the candidates came from a fallback query
  but were scored against the primary one. Passing the loop variable filled all
  three on the next run.
- **Why:** relevance is a property of the (candidate, query) pair, not the slot.
- **Fix:** `checkCandidate(..., query, ...)` inside `for (const query of queries)`
  in both provider adapters.
- **Evidence:** `MISS hero-6 (Petra Treasury Jordan)`; after the fix
  `OK dest-kyoto-4 · openverse · BY 2.0` and the lock reached 31 entries with all
  three FILLED.
- **Scope:** `scripts/images/fetch.ts`.

### L-015 · A relevance gate cannot judge whether a photo is *right* — only a human can
- **Kind:** my-mistake
- **Assumed:** title keywords, dimensions, aspect ratio and an author check were
  enough to trust a download.
- **Happened:** the first batch passed the gate and was still wrong: a night street
  scene was accepted for a desert slot, and one entry's alt text was the file name
  `426A0864`. Both were caught only by opening the contact sheet and reading
  `image-meta.json`.
- **Why:** metadata relevance is not visual correctness.
- **Fix:** (1) generate HTML contact sheets and open them for every batch (brief
  §6.3); (2) take alt text from the manifest, never the photo title; (3) treat a
  near-white `#e8e8e8` or near-black `#080818` dominant colour on a destination
  cover as a smell of a graphic or night shot.
- **Evidence:** `image-meta.json` had `"alt": {"en": "426A0864"}` and
  `"dominantColor": "#080818"`; after the fix alt reads `"Karvan journey"`.
- **Scope:** the image pipeline and any phase adding photography.

### L-016 · `Intl` cannot render Iranian toman; format the number and label it yourself
- **Kind:** not-in-docs
- **Assumed:** `Intl.NumberFormat("fa-IR", { style: "currency", currency: "IRR" })`
  plus a string replace would give toman, and that ×10 converted rial to toman.
- **Happened:** it emitted `ریال ۳٬۹۳۷٬۶۰۰٬۰۰۰` — the rial label — and the stored
  unit was already toman, so the ×10 inflated prices tenfold. Two tests caught it.
- **Why:** ISO 4217 has no toman; `fa-IR` maps `IRR` to "ریال" and ICU has no
  everyday-toman unit.
- **Fix:** for IRT format a plain number with `Intl.NumberFormat` (Persian digits
  come free), append `تومان` / `toman` yourself, keep the rate table in tomans and
  never multiply.
- **Evidence:** `expected '‎ریال ۳٬۹۳۷٬۶۰۰٬۰۰۰' to contain 'تومان'`; after the fix
  `pnpm test:run` → 40 passed.
- **Scope:** `src/lib/format/index.ts` and every price display in `fa`.

### L-017 · Vitest only collects `src/` unless the include pattern is widened
- **Kind:** my-mistake
- **Assumed:** a test next to a script in `scripts/` would be picked up.
- **Happened:** `scripts/images/quality.test.ts` existed but the run reported
  4 files / 13 tests, none new.
- **Why:** `vitest.config.ts` had `include: ["src/**/*.{test,spec}.{ts,tsx}"]`.
- **Fix:** add `"scripts/**/*.{test,spec}.{ts,tsx}"`; the run then reported
  7 files / 40 tests including the new file.
- **Evidence:** `Test Files 4 passed` before, `Test Files 7 passed` after.
- **Scope:** any tests added outside `src/`.

### L-018 · A throwaway probe script in the repo breaks `tsc` by sharing top-level names
- **Kind:** my-mistake
- **Assumed:** two scratch scripts used only from the terminal were harmless.
- **Happened:** `pnpm typecheck` failed with
  `scripts/images/probe.ts(2,7): error TS2451: Cannot redeclare block-scoped variable 'UA'`
  and `TS2393: Duplicate function implementation` — each file is a script (no
  imports/exports), so their top-level `const`s share one global scope.
- **Why:** TypeScript treats a file with no import/export as a global script.
- **Fix:** delete scratch files after use (preferred), or give them an
  `export {}` / a unique name.
- **Evidence:** the two errors above; `pnpm typecheck` exit 0 after deleting the
  probes.
- **Scope:** `scripts/**`; keep the repo free of one-off diagnostics.

### L-019 · Wrapping the adapter beats adding a delay to every method
- **Kind:** my-mistake
- **Assumed:** the React Query hooks alone were enough, so the 150–600ms
  simulation the brief asks for (§3) could wait.
- **Happened:** the mock adapter returned synchronously, so no loading state
  could ever be seen and there was no way to demo the error state at all. When
  adding it, the tempting fix — a `setTimeout` in each of ~20 methods — would
  have been easy to miss one method in.
- **Why:** behaviour that must hold for *every* call belongs at the seam, not in
  each implementation.
- **Fix:** `wrapAdapterWithNetwork(adapter)` in `src/lib/api/mock-network.ts`
  decorates every async method once and is exported as `mockApi`;
  `KARVAN_MOCK_INSTANT=1` turns the simulation off for the test suite, and
  `resetDemoData` is deliberately left instant.
- **Evidence:** `pnpm test:run` with `KARVAN_MOCK_INSTANT=1` → 8 files /
  48 tests, including `src/lib/api/mock-network.test.ts (8 tests)`; the timing
  test asserts a call takes at least `MIN_LATENCY_MS`.
- **Scope:** `src/lib/api/*` and any future adapter.

### L-020 · Under Cache Components, any layout-level runtime read blocks every page in the group
- **Kind:** newer
- **Assumed:** a `(site)` layout could `await getTranslations("nav")` to warm the
  shell's messages.
- **Happened:** `pnpm build` failed with
  `Route "/[locale]/design-system": Next.js encountered uncached or runtime data during prerendering`
  and listed `params`, `headers`, `cookies` and `connection()` as causes.
- **Why:** with `cacheComponents: true`, a layout runs outside a Suspense
  boundary during prerender, so anything request-scoped there poisons the route
  for every page beneath it.
- **Fix:** keep the layout free of params, headers, translations and the current
  time; let each page call `setRequestLocale` itself. When a page genuinely needs
  runtime data, wrap the reading part in `<Suspense>` or mark it `"use cache"`.
- **Evidence:** the build error above against
  `src/app/[locale]/(site)/layout.tsx`; `pnpm build` exit 0 after removing the
  `getTranslations` call.
- **Scope:** every layout under `[locale]`; Phase 4–7 as pages are added.

### L-021 · `new Date().getFullYear()` in a client component still fails prerender
- **Kind:** newer
- **Assumed:** a `"use client"` footer reading the year was safe because it
  hydrates on the client.
- **Happened:** build failed with
  `This value can change between renders ... blocking-prerender-current-time`
  pointing at `site-footer.tsx:70`, then again when the same call moved into the
  server layout.
- **Why:** client components are still server-rendered for the initial HTML, so
  the call happens during prerender; Cache Components treats "current time" as
  non-deterministic data wherever it is read.
- **Fix:** read the year in a tiny component through `useSyncExternalStore` with a
  constant server snapshot (`<CopyrightYear>`), or pass it from a cached server
  computation. Reading it in the layout moves the problem, it does not solve it.
- **Evidence:** `blocking-prerender-current-time` at `site-footer.tsx:70` and
  again at `layout.tsx:16`; `pnpm build` exit 0 after moving it into
  `copyright-year.tsx`.
- **Scope:** footers, "since" copy, relative dates in server components.

### L-022 · A `Math.random()` in the mock adapter is "non-deterministic" to the build
- **Kind:** newer
- **Assumed:** the simulated 150–600 ms latency added in Phase 2 was harmless
  everywhere.
- **Happened:** once a server component (`page.tsx`) started reading through the
  adapter, `pnpm build` failed at
  `src/lib/api/mock-network.ts:62` with `blocking-prerender-random`.
- **Why:** the delay calls `Math.random()`; during prerender that is impure
  runtime data, exactly like the current time.
- **Fix:** `throughMockNetwork` is now instant whenever `typeof window ===
  "undefined"`, so the delay exists only in the browser demo. The test escape
  hatch (`KARVAN_MOCK_INSTANT=1`) still works.
- **Evidence:** the build error naming `randomLatency`; `pnpm build` exit 0 after
  the server guard, with `pnpm dev` still showing the delay client-side.
- **Scope:** the mock adapter and any future seam that uses randomness or time.

### L-023 · lucide-react 1.x dropped brand icons
- **Kind:** newer
- **Assumed:** `Instagram`, `Youtube` and `Twitter` were exported like the other
  ~7,500 icons.
- **Happened:** `pnpm typecheck` failed with
  `Module '"lucide-react"' has no exported member 'Instagram'` (and the other
  two), which broke the footer.
- **Why:** brand marks were removed from the Lucide set for trademark reasons;
  only the generic glyphs (`Rss`, `Music2`, `MessageCircle`, `Pin`) remain.
- **Fix:** draw the six social marks as small hand-written SVGs in
  `src/components/icons/social.tsx` (`currentColor`, 1em) instead of adding a
  second icon package for six shapes.
- **Evidence:** the TS2305 errors; `node -e` listing of exports showing no brand
  names; `pnpm typecheck` exit 0 after the swap. lucide-react 1.91.0.
- **Scope:** footer, share menus, any social icon in later phases.

### L-024 · React Compiler lint rejects `Date.now()` in render, not just `setState`
- **Kind:** not-in-docs
- **Assumed:** only effects were policed by the compiler rules.
- **Happened:** `pnpm lint` reported `Cannot call impure function during render`
  twice in `concierge.tsx`, on `id: \`u-${Date.now()}\`` and the matching
  assistant id.
- **Why:** message ids were computed in the render body, so two renders could
  produce different keys.
- **Fix:** keep a `useRef(0)` counter and derive ids from `++counter.current`
  inside the event handler, not in render.
- **Evidence:** the two `react-hooks` errors; `pnpm lint` exit 0 after the change.
  eslint 10.17.0 / eslint-config-next 16.5.1.
- **Scope:** any list key or id derived from time or randomness.

### L-025 · Prefetching links to routes that do not exist yet logs 404s in every screenshot run
- **Kind:** my-mistake
- **Assumed:** a clean console meant the shell was wired correctly.
- **Happened:** all 10 QA targets logged between 2 and 9
  `Failed to load resource: ... 404 (Not Found)`, while a manual probe found
  none. Capturing response URLs showed they were
  `/tours?_rsc=…`, `/deals?_rsc=…`, `/journal?_rsc=…`, `/compare?_rsc=…`,
  `/account/wishlist?_rsc=…` and three `/tours/<slug>?_rsc=…` — Next's prefetch
  of links whose pages arrive in Phase 4.
- **Why:** `next/link` prefetches in-view links; the header and home cards point
  at real routes that simply have no `page.tsx` yet.
- **Fix:** expected at this stage. Until those pages exist, the QA script should
  ignore `_rsc` 404s for undeclared routes, or the links should use
  `prefetch={false}`. Do not "fix" it by removing the links.
- **Evidence:** the response-URL capture above; the manual `networkidle` probe on
  `/` returning `[]` because it does not wait for prefetches the same way.
- **Scope:** Phase 3–4 QA runs; revisit when the public pages land.

### L-026 · `generateStaticParams` must return real params under Cache Components
- **Kind:** newer
- **Not in docs (well hidden):** the error appears only during "Collecting page data", after a successful compile and typecheck.
- **Assumed:** `export function generateStaticParams() { return []; }` was a
  harmless way to say "render these dynamically".
- **Happened:** four builds in a row failed with
  `When using Cache Components, all generateStaticParams functions must return at least one result`,
  one route at a time (`journal/[slug]`, `help/[category]/[article]`,
  `destinations/[slug]`, `tours/[slug]`, `travel-styles/[slug]`), plus
  `A required parameter (slug) was not provided as a string received object`
  for `/legal/[slug]`.
- **Why:** with Cache Components, Next uses the returned params to validate the
  route at build time, so an empty list is a hard error rather than "no paths".
  And a single-segment route takes `{ slug: "x" }`, not `{ slug: ["x"] }` —
  array params are only for catch-all segments.
- **Fix:** return real seeded slugs (`getDatabase().tours.slice(0, 8).map(…)`),
  and a plain string for single segments. Any slug outside the list still
  resolves dynamically.
- **Evidence:** five consecutive `pnpm build` failures naming exactly those
  routes; `pnpm build` exit 0 afterwards with `○ /en/tours/kyoto-autumn-lanterns`
  and `◐ [+16 more paths]` in the route summary.
- **Scope:** every dynamic route in Phases 4–7.

### L-027 · A page reading `searchParams` needs `export const instant = false`
- **Kind:** newer
- **Assumed:** a server page could read `searchParams` for filters and still be
  prerendered.
- **Happened:** build failed with
  `Route "/[locale]/destinations": Next.js encountered uncached or runtime data during prerendering`,
  pointing at the shell rather than the page, which made it look like a layout
  problem when it was the listing's `await searchParams`.
- **Why:** `searchParams` is per-request; Cache Components refuses to prerender a
  route that reads it outside Suspense.
- **Fix:** Next's own suggested `[block]` option — `export const instant = false`
  in `tours/page.tsx` and `destinations/page.tsx`. The alternative (client-side
  filtering) would have broken shareable filtered URLs, which matters more for a
  listing page than a few ms of server render.
- **Evidence:** the error above; `pnpm build` exit 0 with `ƒ /[locale]/tours`
  (dynamic) in the summary, which is the intended trade-off.
- **Scope:** every listing page with URL-driven filters (Phases 4, 6, 7).

### L-028 · `new Date()` as a default parameter counts as "current time" to the build
- **Kind:** my-mistake
- **Assumed:** `formatRelative(iso, locale)` defaulting `now = new Date()` was
  harmless because the caller passed nothing.
- **Happened:** build failed on the tour detail page with
  `Next.js encountered the unstable value new Date() while prerendering`,
  stack pointing at `formatRelative`'s default argument.
- **Why:** the default is evaluated when the function is called, which here is
  during prerender; the same Cache Components rule that catches `Date.now()` in
  components applies to library helpers.
- **Fix:** show an absolute date on review cards (`formatDate`), which is more
  honest for a review than "3 days ago" anyway. `formatRelative` keeps its
  signature for client-side use.
- **Evidence:** the error naming `src/lib/format/index.ts:89`; `pnpm build`
  exit 0 after the change.
- **Scope:** any helper with a clock or randomness in its default arguments.

### L-029 · A JSON file that starts with `import` was silently written corrupt
- **Kind:** my-mistake
- **Assumed:** `messages/en.pages.json` was valid because the sibling Arabic file
  and the shell files parsed.
- **Happened:** build failed with
  `./messages/en.pages.json:1:1 Error: Unable to make a module from invalid JSON`
  showing the file begins with `import {`. Typecheck and lint had both passed,
  because JSON is only validated when a module imports it.
- **Why:** the file was written in two passes and the first characters were
  mangled; nothing in the fast checks parses message files.
- **Fix:** repaired the first line, then validated all six message files with
  `node -e "JSON.parse(require('fs').readFileSync(f))"`.
- **Evidence:** the build error; all six files report `OK` under the JSON.parse
  loop; `pnpm build` exit 0.
- **Scope:** `messages/**`; add a message-file parse check to `pnpm verify`.

### L-030 · Prefetch noise hides real 404s unless the QA run separates them
- **Kind:** my-mistake
- **Assumed:** a console message containing "404" meant the page was broken.
- **Happened:** the first Phase 4 QA sweep reported `0/25 pages clean` while
  every page returned 200 with correct `h1`, no overflow and no broken images.
  Capturing response URLs showed the only misses were `?_rsc=` prefetches for
  `/account/wishlist`, `/checkout`, `/login` — routes that arrive in Phases 5–6.
- **Why:** Next prefetches in-view links, and my filter looked for the string
  "_rsc" in the console text, which never contains a URL.
- **Fix:** listen to the `response` event, sort 4xx into `real404s` (documents and
  assets) and `prefetch404s` (`?_rsc=`), and fail only on the former. Ignore
  "Failed to load resource" console text entirely, since it duplicates the
  response with less information.
- **Evidence:** `0/25 pages clean` before, `25/25 pages clean` after, with
  `prefetch-misses:1` shown per page and 12 on `/sitemap` (it links every route).
- **Scope:** `scripts/qa-phase4.mjs`; the Phase 8 `qa:links` script must do the
  same split.

### L-031 · A wrong i18n namespace renders the raw key on screen and passes every check
- **Kind:** my-mistake
- **Assumed:** asking for `itiT("showAll")` from the `itinerary` namespace would
  throw during the build if the key lived in `gallery`.
- **Happened:** typecheck, lint, tests and `pnpm build` all passed, and the
  gallery button rendered the literal text `itinerary.showAll`. Only the browser
  probe that dumped button labels found it.
- **Why:** next-intl returns the key path when a message is missing rather than
  failing the render, and the build never executes that client component's label.
- **Fix:** read from the right namespace (`galT("showAll")`), and add a QA check
  that matches rendered `main` text against `\b[a-z]+\.(showAll|label|title|…)`
  so a raw key cannot ship again.
- **Evidence:** `detail page buttons: [… "itinerary.showAll", "Download itinerary" …]`;
  after the fix the label is "Show all 4 photos" and the QA key-scan is empty.
- **Scope:** every `getTranslations("…")` handle; remind later phases.

### L-032 · A partial JSX edit leaves an unclosed tag that only `tsc` reports
- **Kind:** my-mistake
- **Assumed:** inserting a `<section id="overview">` wrapper around existing facts
  would be safe because the fragment looked balanced.
- **Happened:** `tsc` failed with
  `JSX element 'section' has no corresponding closing tag` at the wrapper I had
  just added — twice, because the first fix closed it in the wrong place.
- **Why:** the surrounding markup was one long block; adding an opening tag
  without re-reading the closing sequence moved the error far from the edit.
- **Fix:** read the whole block, then close `overview` immediately after the
  `<dl>` so `highlights` stays a sibling section. `pnpm typecheck` is the check
  that catches this in seconds.
- **Evidence:** two consecutive TS17008 errors; typecheck exit 0 after the
  corrected close.
- **Scope:** any surgical JSX edit; run typecheck immediately after.

### L-033 · Two QA assertions were wrong, not the UI
- **Kind:** my-mistake
- **Assumed:** `document.querySelectorAll('[role="dialog"]').length === 0` meant
  the quick view had closed, and `img === 0` on a listing meant broken cards.
- **Happened:** both reported FAIL on a working page. The cookie banner is also a
  `role="dialog"`, so one always remained; and listing cards render the branded
  placeholder (Decision D-011), so there is no `<img>` until image slots are
  filled. A third false positive came from scanning `document.body.textContent`,
  which includes Next's inline `<script>` bodies and matched JavaScript
  identifiers like `document.documentElement`.
- **Why:** the assertions described the implementation rather than the behaviour.
- **Fix:** match the dialog by `aria-label` (`[role="dialog"][aria-label="Photo
  gallery"]`), treat placeholders as legitimate, and scan only
  `document.querySelector("main").innerText`.
- **Evidence:** `FAIL tours-grid … img=0 ph=11` and
  `RAWKEYS=["document.documentElement", …]` before; 6/6 clean after, with the
  interaction block reporting `lightbox-open=true closed-on-esc=true`.
- **Scope:** every QA script; assert user-visible behaviour, not DOM counts.

### L-034 · A `.mjs` QA script cannot contain TypeScript syntax
- **Kind:** my-mistake
- **Assumed:** writing `(element as HTMLElement | null)?.innerText` inside a
  `page.evaluate` arrow was fine because the repository is TypeScript.
- **Happened:** `SyntaxError: Unexpected identifier 'as'` at module load, before
  Playwright even launched.
- **Why:** `.mjs` is plain ESM; there is no transform step for scripts.
- **Fix:** keep browser-evaluated callbacks plain JavaScript, or rename the file
  to `.mts` and run it with `tsx`.
- **Evidence:** the SyntaxError pointing at the cast; the run passed after
  replacing it with `const main = document.querySelector("main")`.
- **Scope:** `scripts/qa-*.mjs`; prefer `.mts` when types are wanted.

### L-035 · A form that writes a query string the page never reads is a dead end
- **Kind:** my-mistake
- **Assumed:** because `/help` had a search form with `name="q"`, search worked.
- **Happened:** the page took only `params`, never `searchParams`, so submitting
  `/help?q=passport` re-rendered the identical unfiltered list. Typecheck, lint,
  tests, build and both earlier QA scripts all passed — none of them submitted
  the form and compared the result.
- **Why:** a `GET` form that changes the URL looks like working search in the
  DOM; only an interaction test that compares before/after counts catches it.
  The brief calls this out directly ("no dead ends", §0.4).
- **Fix:** read `searchParams.q`, filter one list that feeds both sections, echo
  the query back into the input with `defaultValue`, show an explicit empty
  state, and add `export const instant = false` because the page now reads
  request data (L-027).
- **Evidence:** `scripts/qa-phase4c.mjs` — unfiltered 8 articles, `?q=passport`
  → 6 with the heading `Popular articles — “passport”`, `?q=zzzznothing` → empty
  state shown. Before the fix the count was 8 in all three cases.
- **Scope:** every page with a search or filter form; assert the *result*, not
  the presence of the input.

### L-036 · An anchor in the section nav must be checked against the DOM, not assumed
- **Kind:** my-mistake
- **Assumed:** `SectionNav` listing `#departures` meant the section existed —
  the table was clearly on the page.
- **Happened:** the departures `<section>` had no `id`, so four of the five nav
  anchors resolved and the fifth silently did nothing. No console error, no
  failing check; nothing in the build looks at `href="#…"` targets.
- **Why:** a missing fragment identifier is invisible to every static check.
- **Fix:** added `id="departures"` plus `scroll-mt-24` so the sticky header does
  not cover the heading, and a QA step that resolves every `nav[aria-label=
  "Sections"]` href with `document.getElementById` and then clicks one.
- **Evidence:** `scripts/qa-phase4c.mjs` reports all five anchors `ok` and
  `click #departures → scrolled: true`.
- **Scope:** every scrollspy nav; the Phase 6/7 shells will use the same pattern.

## Phase 5

### L-037 · A demo-credential constant that nobody checks drifts from the seed
- **Kind:** my-mistake
- **Assumed:** the login page's "demo credentials" chip could advertise
  `sara@karvan.travel` / `daniel@karvan.travel`; the seed surely uses something
  similar, and the password is the only thing that matters in a mock.
- **Happened:** the Phase 5 test
  `demo accounts > point at seeded customers so a signed-in checkout can prefill`
  failed with
  `AssertionError: expected 'sara.ahmadi@example.com' to be 'sara@karvan.travel'`.
  The real seed values are `sara.ahmadi@example.com` (`build-people.ts:54`) and
  `daniel@karvanjourneys.example` (`build-partners.ts:52`).
- **Why:** the email is the only field that joins a sign-in to a row. A chip that
  autofills an address no customer owns produces a session with no trips, and the
  failure looks like "the account area is broken" rather than "the demo chip is
  wrong". Nothing in typecheck, lint or the build compares a constant to seed
  data — only a test that loads both can.
- **Fix:** `DEMO_ACCOUNTS` in `src/lib/auth/validation.ts` now carries the seed
  emails plus the `customerId` / `staffId` they resolve to, and the test asserts
  the pairing against `mockAdapter.customers.byId`.
- **Evidence:** the assertion failure above; after the change,
  `KARVAN_MOCK_INSTANT=1 pnpm test:run` → `Test Files 12 passed (12)`,
  `Tests 90 passed (90)`.
- **Scope:** every demo credential chip (Phase 5 auth, Phase 6 account, Phase 7
  admin); read the identifier from the seed, never type it by hand.

### L-038 · `pnpm` on Windows PowerShell prints a `NativeCommandError` block on success
- **Kind:** tools
- **Assumed:** a red `RemoteException` / `NativeCommandError` in the output meant
  the check had failed, so the first few runs looked broken.
- **Happened:** every `pnpm <script>` run printed
  ```
  pnpm.exe : $ next typegen && tsc --noEmit
  At C:\Users\MAJID\AppData\Roaming\npm\pnpm.ps1:14 char:3
  +   & "$basedir/node_modules/pnpm/pnpm.exe"   $args
  +   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
      + CategoryInfo          : NotSpecified: ($ next typegen && tsc --noEmit:String) [], RemoteException
  ```
  and still exited `0` with the real output underneath.
- **Why:** `pnpm.ps1` writes the resolved script line to stderr; PowerShell turns
  any stderr line from a native command into an `ErrorRecord`. It is the script
  echo, not an error.
- **Fix:** judge a check by the exit code, not by the presence of red text —
  `pnpm lint 2>&1 | Select-Object -Last 6; "EXIT: $LASTEXITCODE"` prints
  `EXIT: 0`. Keep `Select-Object -Last N` so the real tail is not buried.
- **Evidence:** `pnpm typecheck` → `✓ Types generated successfully`, then
  `TYPECHECK EXIT: 0`; `pnpm lint` → `EXIT: 0`; `pnpm build` → `BUILD EXIT: 0`
  with `○ /en/track-booking` and `ƒ Proxy (Middleware)` in the route summary.
  pnpm 12.29.0, PowerShell 5.1.
- **Scope:** every verification run on this machine; the Phase 8 `qa:*` scripts
  must not treat stderr noise as failure either.

### L-039 · Zod enum referenced before its declaration is a runtime TDZ crash, not a type error
- **Kind:** not-in-docs
- **Assumed:** adding `paymentMethod: paymentMethodSchema.optional()` to
  `bookingSchema` was safe because the enum is declared in the same file.
- **Happened:** TypeScript is happy with a forward `const` reference inside an
  object literal's *type* position, but `z.object({...})` evaluates the shape at
  module load, so `paymentMethodSchema` is read while still in its temporal dead
  zone — `ReferenceError: Cannot access 'paymentMethodSchema' before
  initialization` the first time anything imports the schemas module. Caught while
  writing the edit; the enum was moved above `bookingSchema` before any run.
- **Why:** `z.object` runs eagerly at import time, unlike a `type` which is erased.
  A `const` declared below the call site is uninitialised at that moment.
- **Fix:** declare the enum (and its inferred type) above the first schema that
  uses it; a comment at the declaration says why the order matters.
- **Evidence:** reading `src/lib/schemas/index.ts` after the first edit showed
  `paymentMethodSchema` at line 289 and `bookingSchema` using it at 280;
  `pnpm typecheck` → exit 0 and `KARVAN_MOCK_INSTANT=1 pnpm test:run` → 90 tests
  pass after the reorder. **Unverified:** the exact ReferenceError text was not
  reproduced by running the broken order.
- **Scope:** `src/lib/schemas/index.ts` and every eager builder (`z.object`,
  `z.enum`, module-level `Map`s) that reads a later declaration.

### L-040 · A module-local `Map` overlay does not survive the navigation your own brief requires
- **Kind:** not-in-docs
- **Assumed:** Phase 2's `bookingsOverlay = new Map()` inside `mock-adapter.ts` was
  enough to satisfy "the booking must appear in `/account/trips` and
  `/admin/bookings`".
- **Happened:** it is enough within one page session, but the requirement is about
  a *different route after checkout*. A client-side navigation keeps the module
  instance of an already-loaded chunk only by luck of bundling; a reload or a
  fresh entry into `/account/trips` drops the Map and the booking vanishes.
- **Why:** the overlay lives in memory of whichever JS context imported it — in
  the App Router a server render and the browser are two different contexts, and
  a hard load starts with an empty one.
- **Fix:** mirror every write into `localStorage` under one key per collection
  (`src/lib/mock/local-overlay.ts`), merge seed + overlay on read, keep the Map as
  a write-through cache, and clear both in `resetDemoData()`. Reads stay
  server-safe (`typeof window === "undefined"` returns no overlay) so prerender
  remains deterministic (L-021/L-022).
- **Evidence:** `src/lib/mock/__tests__/checkout.test.ts` →
  `persists the booking to storage so a navigation does not lose it` asserts the
  `karvan:bookings-overlay` key holds the new ref, and
  `clears the overlay on resetDemoData` asserts it empties; both pass in the
  90-test run.
- **Scope:** every mock mutation that must be visible on another route —
  bookings now, leads already, wishlist/reviews in Phase 6.

### L-041 · `Field` clones its direct child, so a wrapper `<div>` steals the `id`
- **Kind:** my-mistake
- **Assumed:** wrapping an `<Input>` in a `<div className="relative">` for the
  card-brand badge was harmless; `Field` still received the input.
- **Happened:** `Field` calls `React.cloneElement(children, { id: htmlFor, … })`.
  With a `<div>` as the direct child, the `id="card-number"` landed on the div and
  the `<input>` had no id. The label's `htmlFor` pointed at a div, and QA failed
  with `Element is not an <input> … locator resolved to <div id="card-number">`.
- **Why:** `cloneElement` attaches props to the element it is given, not to
  descendants. TypeScript cannot see the mismatch because the props type is
  `Record<string, unknown>`.
- **Fix:** `NumberInput` in `card-form.tsx` accepts the cloned props and spreads
  them onto the real `<Input>`, keeping the badge in its wrapper.
- **Evidence:** QA `booking-flow` filled `#card-number` and `#card-name` after the
  fix; the failure before it is quoted above.
- **Scope:** every `Field` whose child is a wrapper component (selects, comboboxes,
  password-with-toggle in Phase 6/7); the direct child must forward `id`.

### L-042 · A booking saved only in `localStorage` is invisible to a server page
- **Kind:** not-in-docs
- **Assumed:** L-040's persisted overlay would let `/checkout/success/[ref]`
  resolve a fresh booking because the adapter merges seed + overlay on read.
- **Happened:** the overlay is read only in the browser (`typeof window ===
  "undefined"` returns none, L-021/L-022). The server RSC render of the success
  page found no booking and called `notFound()`, so a real completed checkout
  landed on 404 (`ref=KRN-… visible=false`, screenshot showed the dune 404).
- **Why:** the App Router renders the page on the server first, even during a
  client-side navigation. Server and browser are separate JS contexts, and the
  server has no access to `localStorage`.
- **Fix:** `SuccessView` is a client component; the server page renders it when
  the seed has the ref, and otherwise renders `SuccessClient`, which resolves the
  ref through `api.bookings.byRef` in the browser (plain `useEffect`, because no
  `QueryProvider` is mounted in the checkout layout) and calls `notFound()` only
  when the ref truly does not exist. It shows a skeleton while loading.
- **Evidence:** `scripts/qa-phase5.mjs` → `booking-flow ref=KRN-J6QTF6
  visible=true`, `27/27 checks clean`; the success screenshot shows the boarding
  pass.
- **Scope:** every route that reads a mock mutation made in another route
  (`/account/trips`, `/admin/bookings` in Phase 6/7) — a server page must have a
  client fallback or read the data on the client.

### L-043 · A JSX prop named `ref` trips the React Hooks lint rule
- **Kind:** tools
- **Assumed:** `<SuccessClient ref={ref} />` was a normal prop pass.
- **Happened:** `pnpm lint` failed with `react-hooks/refs`: `Passing a ref to a
  function may read its value during render`, pointing at `api.bookings.byRef(ref)`
  in the server page — the value was never touched like a React ref.
- **Why:** the compiler-backed rule treats a prop or value it sees passed as
  `ref=` as a React ref, escaping the page component's scope. Renaming the local
  variable did not help; only removing `ref=` from the JSX did.
- **Fix:** the prop is `reference` on `SuccessClient`.
- **Evidence:** after the rename `pnpm lint` → exit 0 with zero warnings;
  `pnpm typecheck` and `pnpm build` also exit 0.
- **Scope:** any component prop named `ref` that is not a DOM/React ref — use
  `reference` or a domain name instead.

### L-044 · QA must wait for async UI, and must not count a 404 route's own document as a broken link
- **Kind:** my-mistake
- **Assumed:** fixed 600 ms waits and the `response` listener were safe for all
  pages.
- **Happened:** two failures in `qa-phase5.mjs`: (1) the 404 check listed
  `/this-page-does-not-exist` as a real 404 even though that is the expected
  status; (2) after the success page moved to a client lookup with simulated API
  latency, the screenshot was taken during the skeleton and `refVisible` was
  false; `#card-name` also timed out once on a fixed 500 ms wait.
- **Why:** the listener recorded every status ≥ 400, and fixed timeouts race the
  mock network (150–600 ms per call, L-025).
- **Fix:** ignore the document response when the target is a `notfound` route;
  wait on `getByText(ref).waitFor()` and `locator("#card-number").waitFor()`
  instead of fixed delays; `SuccessClient` now fetches tour and departures with
  `Promise.all`.
- **Evidence:** `27/27 checks clean`, `QA_EXIT=0`.
- **Scope:** every QA script that checks 404 pages or async client views
  (account and admin QA in Phase 6/7).

### L-045 · A CSS grid with no `grid-cols-1` lets one long child widen the whole mobile page
- **Kind:** not-in-docs
- **Assumed:** `grid gap-5 lg:grid-cols-2` was a single column on mobile and
  would shrink to the viewport, because the cards inside already had
  `overflow-hidden` and `truncate` text.
- **Happened:** `scripts/qa-phase6.mjs` at a 390px viewport reported
  `overflow=true` on `/account`, `/account/messages` and `/account/notifications`:
  `document.documentElement.scrollWidth` was 420, 547 and 452 against a 390px
  `clientWidth`. A bounding-box probe showed the `Panel` cards 404–531px wide
  with the header stopping at 390px.
- **Why:** a grid with no explicit `grid-template-columns` gets an implicit
  `auto` column. Its minimum size is the largest item's `min-content`, not 0.
  A truncating title inside a flex row without `min-w-0` on every flex/grid
  ancestor sets a large `min-content`, so the column — and the page — grows
  wider than the viewport. `grid-cols-1` in Tailwind 4.3 is
  `repeat(1, minmax(0, 1fr))`, which caps that minimum at 0.
- **Fix:** every collapsing grid in `src/components/account/*.tsx` now starts
  `grid grid-cols-1 gap-…` (28 grids, applied with `sed`), and `Panel` in
  `ui.tsx` carries `min-w-0`.
- **Evidence:** `QA_BASE="http://localhost:3005" node scripts/qa-phase6.mjs` →
  `overview-mobile`, `messages-mobile`, `notifications-mobile` all
  `overflow=false`, `44/44 checks clean`; Tailwind CSS 4.3.3, Chrome (Playwright
  1.66.0).
- **Scope:** any responsive grid whose children contain truncating text or
  tables — account, admin and public pages.

### L-046 · `useSyncExternalStore` whose `getSnapshot` returns `Date.now()` loops in production and throws React error #185
- **Kind:** tools
- **Assumed:** `useSyncExternalStore(subscribe, () => Date.now(), () => 0)` was
  a safe ticking clock: subscribe fires once a second and the server snapshot
  is 0.
- **Happened:** after the extras step, clicking Continue to the payment step
  produced `Minified React error #185; visit https://react.dev/errors/185`
  and the page fell to the error boundary (`Something broke … Reference:
  ERR-13FWAJ`). `#card-number` never mounted. The same step passed on some runs
  and failed on others.
- **Why:** React calls `getSnapshot` more than once per render and compares the
  results with `Object.is`. `Date.now()` changes between two calls that cross a
  millisecond boundary, so React treats the store as changed, schedules another
  render, and repeats until it throws the maximum-update-depth error. It only
  shows when rendering takes more than a millisecond, which is why it was
  intermittent and did not appear in the dev build.
- **Fix:** bucket the snapshot to the tick so it is stable within a render:
  `() => Math.floor(Date.now() / intervalMs) * intervalMs` in `useNow`
  (`src/components/checkout/hold-timer.tsx`).
- **Evidence:** after the change, `pnpm build` exit 0 and
  `QA_BASE="http://localhost:3005" node scripts/qa-phase6.mjs` →
  `booking-to-trip ref=KRN-BSG5JG inTrips=true detail=true refOnDetail=true`,
  `44/44 checks clean`; react@19.3.1, react-dom@19.3.1, next@16.5.1.
- **Scope:** any `useSyncExternalStore` snapshot built from `Date.now()`,
  `Math.random()` or a fresh object — bucket or cache it.

### L-047 · Playwright `getByText` matches a textarea's live value, so the wait resolves before send finishes
- **Kind:** tools
- **Assumed:** waiting for `page.getByText(reply)` after clicking Send proved
  the message had been saved and rendered in the thread.
- **Happened:** QA reported `shown=true stored=false` for `message-reply`: the
  reply text was still in the composer and `karvan:account-threads` in
  localStorage did not contain it; a debug run showed
  `textarea value after send: QA reply 1798315217504`. Nothing was wrong in the
  app — the simulated API was still in flight.
- **Why:** Playwright 1.66's `getByText` matches `<textarea>` by its current
  value, not only by text nodes, so the locator found the draft in the
  composer before `api.messages.send` resolved and cleared it.
- **Fix:** in `scripts/qa-phase6.mjs`, wait for the sent bubble inside a list
  item (`locator("li", { hasText: reply })`) and wait for the overlay write with
  `page.waitForFunction(...)`. The traveler check waits for parsed
  `firstName === "Qa" && lastName === "Tester"` because name parts are stored
  separately.
- **Evidence:** `QA_BASE="http://localhost:3005" node scripts/qa-phase6.mjs` →
  `message-reply shown=true stored=true`, `traveler-save shown=true stored=true`,
  `44/44 checks clean`.
- **Scope:** any QA flow that sends a message, or checks a form value before
  the async submit resolves.

### L-048 · A new enum value needs its `next-intl` key before QA passes: missing keys appear only when mock data hits that state
- **Kind:** not-in-docs
- **Assumed:** every `account.status.*` key was already present because `pnpm
  build` and the sign-in smoke test passed.
- **Happened:** `payments-en` and `payments-fa` failed the raw-key probe with
  `KEYS=["account.status.redeemed"]` and console error
  `MISSING_MESSAGE: account.status.redeemed (en)`. `next-intl` renders the key
  string itself when the key is missing.
- **Why:** the seeded gift cards include a `redeemed` status that only the
  Payments page renders; no build-time check validates keys against seed data.
- **Fix:** added `"redeemed"` to `messages/en.account.json`
  (`"Redeemed"`) and `messages/fa.account.json` (`"استفاده‌شده"`), and parsed
  both JSON files before rebuilding.
- **Evidence:** `payments-en` / `payments-fa` → `rawKeys=0`, no console error;
  `44/44 checks clean`; next-intl@4.17.3, next@16.5.1.
- **Scope:** every page that renders enum/status values from seeded data in
  both locales.

### L-049 · A heatmap's `sr-only` spans escaped an `overflow-x-auto` rail and made the whole page 562px wide on a 390px phone
- **Kind:** tools
- **Assumed:** the occupancy heatmap rail (`overflow-x-auto`) clipped its cells,
  so a 12-column heatmap could not widen the dashboard on mobile.
- **Happened:** `dashboard-mobile` failed the QA overflow check. A probe read
  `documentElement.scrollWidth = 562` while `body.scrollWidth = 390`, and
  `getComputedStyle` on every ancestor showed `scrollWidth === clientWidth`.
  Setting `overflow: hidden` anywhere changed nothing; hiding the heatmap grid
  dropped the document back to 390.
- **Why:** every heatmap cell carried `<span className="sr-only">{percent}%</span>`.
  Tailwind's `sr-only` is `position: absolute`; the rail had no `position`, so the
  spans were positioned against the nearest positioned ancestor — outside the
  rail's clip.
- **Fix:** `relative` on both scroll rails (`charts.tsx` heatmap, the top-tours
  table wrapper), and the heatmap moved from `min-w` on the grid to fluid
  `minmax(0,1fr)` tracks so the week labels never force a width.
- **Evidence:** the same probe after the fix reads `documentElement.scrollWidth
  = 390`; `QA_BASE="http://localhost:3005" node scripts/qa-phase7.mjs` →
  `38/38 checks clean`, `dashboard-mobile: no horizontal overflow`.
- **UpFork:** this is published lesson **L-R71P** ("Tailwind's sr-only is
  position:absolute: a scroll rail without `relative` doesn't clip its cards'
  hidden text"); it was confirmed against this build with tailwindcss@4.3.3,
  next@16.5.1 and playwright@1.66.0 rather than redrafted.
- **Scope:** every horizontal rail, table scroller or carousel whose children
  contain `sr-only` or any absolutely positioned text.

### L-050 · A "this week" dashboard widget was empty because the seeded departures skip the holiday week
- **Kind:** not-in-docs
- **Assumed:** 535 seeded departures over the next 12 months guarantee rows in
  any seven-day window, so "Departures this week" will always fill.
- **Happened:** on 2026-12-27 the dashboard showed only the empty state in
  English, Persian and dark mode. A probe printed `in week 0`; the first future
  departure was `2027-01-14` (Cairo), three weeks out.
- **Why:** the seed builds departures from a fixed pattern, not from "today";
  holiday weeks genuinely have none. An empty operations widget looks broken
  even when it is honest.
- **Fix:** `buildAdminDashboard` returns `departuresFallback: true` and the next
  six future departures when the seven-day window is empty; the panel subtitle
  says "No departures in the next seven days — showing the next ones"
  (`admin.dashboard.departures.fallback`, en + fa).
- **Evidence:** probe output `in week 0` then the next eight dates; the same
  `qa-phase7.mjs` run shows six departures with the fallback subtitle in the
  en/fa/dark screenshots, `38/38 checks clean`.
- **Scope:** every widget with a relative time window over seeded demo data —
  departures, "due this week", "new this month", leaderboards.

### L-051 · Net revenue summed `booking.paidCents`, so refunds never left the figure
- **Kind:** not-in-docs
- **Assumed:** a booking row's `paidCents` is money the operator kept, so the
  sum of `paidCents` in a period is net revenue.
- **Happened:** the first KPI draft showed net revenue moving with gross and
  never dropping when the refund queue grew; refunds lived in their own table
  the dashboard never read.
- **Why:** money enters through `payments` (status `succeeded`) and leaves
  through `refunds` (status `approved` or `paid`). A booking total is the sale,
  not the cash movement.
- **Fix:** `buildAdminDashboard` computes net revenue as succeeded payments in
  the range minus approved/paid refunds in the range, and every KPI is covered
  by `src/lib/mock/admin.test.ts` (the test recomputes gross and bookings from
  the same rows).
- **Evidence:** `KARVAN_MOCK_INSTANT=1 pnpm test:run` → `116 passed` (six new
  admin tests); dashboard 30-day figures gross `$391,207` vs net `$17,392`, which
  is what the ledger holds.
- **Scope:** any analytics layer over bookings/payments/refunds; never label a
  sale total as revenue.

### L-052 · A 321-row admin table made a 22,000px page; paginate seeded lists and cap kanban columns
- **Kind:** tools
- **Assumed:** a client table over 321 in-memory bookings is fine because there
  is no network round trip and no server paging.
- **Happened:** the QA screenshots of `/admin/bookings` were 4.9 MB and
  `21,510px` tall (`38,226px` at 390px): all 321 rows rendered at once, and the
  board drew every card in each of six columns.
- **Why:** the list rendered the whole array and the board rendered every card;
  nothing limited rows per page or cards per column. Long pages paint slowly,
  cannot be reviewed as one screenshot and push the footer controls far away.
- **Fix:** the list slices to `PAGE_SIZE = 25` with a footer ("Showing 15–39 of
  321", Previous/Next, page reset on filter change); each board column shows its
  first 10 cards plus "+N more in the list" while the header keeps the full count.
- **Evidence:** the full-page screenshot fell from `21,510px` to `2,245px`
  (mobile `38,226px` → `3,947px`); `qa-phase7.mjs` checks "list is paginated"
  (`tbody tr === 25`) and "next page works"; `127/127 checks clean`.
- **Scope:** any console list or kanban over seeded data; a demo with hundreds
  of rows is the normal case, not the exception.

### L-053 · A month calendar opened on an empty grid because seeded departures start weeks out
- **Kind:** not-in-docs
- **Assumed:** defaulting a month calendar to today shows available departures,
  because the seed spans the next 12 months.
- **Happened:** on 2026-12-27 the month view at `/admin/bookings/calendar` drew
  42 empty cells: the first seeded departure is `2027-01-14` (the seed starts at
  least ~17 days out), so December has none.
- **Why:** `buildDepartures` places departures by an offset pattern after today,
  so a late-month "today" always lands in an empty month.
- **Fix:** the default anchor is the first departure with
  `startDate >= today` (falling back to today when none exists); the Today button
  still sets the anchor to today so the empty current month stays reachable.
- **Evidence:** `bookings-calendar.png` before the fix was an empty December
  grid, after it opens on January 2027 with chips in the cells; calendar QA
  checks pass in the same `127/127` run.
- **Scope:** every calendar/timeline over relative seeded dates; pick the view
  window from the data, not from the clock alone.

### L-054 · Playwright `getByText(name, {exact:true})` found 0 rows that also render an amount in the same `<p>`
- **Kind:** tools
- **Assumed:** `getByText("Booking created", { exact: true })` matches the
  activity row, because the label is its own text.
- **Happened:** QA printed `FAIL detail: activity tab shows the timeline — 0`
  while the row was on screen: the `<p>` also contains a nested amount span, so
  its full text is `Booking created $9,537`.
- **Why:** Playwright's text engine compares the element's full normalized text,
  including nested children, and `exact: true` rejects the longer string. The
  tab click also renders on the next frame.
- **Fix:** match a regex (`getByText(/Booking created/)`) or a row locator, and
  add a short wait after switching tabs before counting.
- **Evidence:** the failing check counts 0; after the change the same check is
  `ok` in a `127/127 checks clean` run on Playwright 1.66.0.
- **Scope:** every text assertion over a row that renders a secondary value
  (amount, count, date) inside the same element.

### L-055 · The destination row carries a localized `country`, so copying it into a `countryCode: string` field broke the build
- **Kind:** my-mistake
- **Assumed:** `destination.country` in the seeded db is the ISO country code,
  because the departures detail type calls its field `countryCode`.
- **Happened:** `pnpm typecheck` and `next build` both failed with
  `src/lib/mock/build-departures.ts(246,5): error TS2322: Type
  '{ ... countryCode: { en: string; fa: string; }; }' is not assignable to type
  '{ ... countryCode: string; }'`.
- **Why:** the `Destination` schema has three country fields: `country`
  (localized display name), `countryCode` (ISO 3166-1 alpha-2) and the flag
  needs the code. The builder passed the display name into the code slot, so the
  type error was right and the UI would have printed an object.
- **Fix:** `countryCode: destination.countryCode` in
  `adminDepartureDetail` (`src/lib/mock/build-departures.ts`).
- **Evidence:** the failing `pnpm typecheck` output above; after the one-line
  change `pnpm typecheck` → 0, `pnpm build` → 0.
- **Scope:** any join that copies a `Destination` field; read
  `src/lib/schemas/index.ts` before mapping localized keys to plain strings.

### L-056 · A detail-page QA check that followed the filtered row found an empty manifest
- **Kind:** my-mistake
- **Assumed:** after filtering the departures list by "Sold out", the first row
  is a good sample for the detail page and its passenger table.
- **Happened:** `qa-phase7.mjs` printed
  `FAIL departure-detail: passenger rows drawn — 0` while the page itself was
  fine: the chosen departure had no active booking, so its manifest was
  legitimately empty.
- **Why:** the QA step opened the side panel on a sold-out row, then reused the
  first row link after the filter; sold-out departures in the seed can have zero
  bookings. The assertion tested data, not the rendering.
- **Fix:** reopen the unfiltered list and walk the rows until one shows a
  non-zero "Bookings · pax" cell, then open that row's detail link.
- **Evidence:** before the change `178/179 checks clean` with the single FAIL;
  after it `179/179 checks clean` (`QA_BASE="http://127.0.0.1:3005" node
  scripts/qa-phase7.mjs`).
- **Scope:** every QA flow that discovers a route from a filtered list; choose a
  row that contains the data the assertion needs.

### L-057 · A finance create mutation that pushes into the seeded db array is not persisted across reloads
- **Kind:** my-mistake
- **Assumed:** adding a new invoice by pushing onto `getDatabase().invoices` would behave like the booking wizard, which persists through the localStorage overlay.
- **Happened:** the invoice shows up immediately in the list (the in-memory seed array is mutated), but a full reload resets it, because no `upsertOverlay`/`ACCOUNT_KEYS` write happens.
- **Why:** `getDatabase()` returns the cached seed object; mutating its array changes the in-memory state for the tab, but the overlay layer (L-040) is what survives navigation and reload. Bookings, tours and leads all route their mutations through overlay helpers; invoices do not.
- **Fix:** for any admin create that must survive a reload, route it through the overlay helpers (`upsertOverlay` + a read-merge in the list builder), or accept that it is session-only and document it. The current invoice create is session-only.
- **Evidence:** `src/lib/api/mock-adapter.ts` `admin.invoices.create` pushes onto `db.invoices`; `src/lib/mock/local-overlay.ts` has no invoice key.
- **Scope:** finance module, any future admin create (payments/refunds are read-only in this phase).

### L-058 · A new admin dynamic route without generateStaticParams breaks the production build
- **Kind:** my-mistake
- **Assumed:** adding `[id]`/`[ticket]`/`[section]` admin pages like the static list routes would build the same way.
- **Happened:** `pnpm build` failed with `Next.js encountered URL data usePathname() in a Client Component outside of <Suspense>` while prerendering `/en/admin/leads/[id]`, `/en/admin/content/journal/[id]` and `/en/admin/support/[ticket]`.
- **Why:** the admin shell is a client component that calls `usePathname()`. Dynamic admin routes need `generateStaticParams` (like `customers/[id]` and `invoices/[id]`) so Next prerenders one known param and leaves the rest on-demand. The first build attempt also hid the failure because the output was piped into `grep`.
- **Fix:** add `generateStaticParams()` to every new dynamic admin route (`leads/[id]`, `support/[ticket]`, `suppliers/[id]`, `content/journal/[id]`, `settings/[section]`). Check build exit status with `${PIPESTATUS[0]}`, not a filtered message.
- **Evidence:** `pnpm build` exited 1 before; exited 0 after adding the functions, and all new routes returned 200 on port 3005.
- **Scope:** every dynamic route added under `/[locale]/(admin)/admin/**`.

### L-059 · A catalog or settings edit that only mutates the seed object vanishes on reload
- **Kind:** my-mistake
- **Assumed:** `api.admin.destinations.create`, `extras.update`, `stays.create`, `customers.create` and `settings.update` could write straight into `getDatabase()` rows; the list would show them at once.
- **Happened:** the new row or field was visible right after saving, then gone after a full reload (same failure as L-057 for invoices).
- **Why:** the demo database is a cached seed object; only the localStorage overlay (`upsertOverlay` + read-merge builders in `mock-adapter.ts`) survives navigation and reload. Lists read the raw seed, so writes to the seed alone are lost.
- **Fix:** added overlay keys (`DESTINATIONS_KEY`, `EXTRAS_KEY`, `STAYS_KEY`, `CUSTOMERS_KEY`, `ADMIN_SETTINGS_KEY`), `mergedCatalogDb()` / `mergedCustomersDb()` reads, and `upsertOverlay` writes in every new create/update. `adminSettingsSection(key, saved?)` merges saved fields by label.
- **Evidence:** `pnpm typecheck` 0, `pnpm lint` 0, `pnpm build` 0 after the change.
- **Scope:** any admin create or edit under `src/lib/api/mock-adapter.ts`.

### L-060 · A saved widget order with a removed id leaves a hole unless merged against known ids
- **Kind:** my-mistake
- **Assumed:** persisting `widgetOrder: string[]` in zustand and reading it back would always hold the current ten ids.
- **Happened:** after a widget is renamed or removed in a later build, `order.filter(id => visible.includes(id))` skips the stale id but also loses the new widget from the layout; an older saved state without `widgetOrder` would make `.map` crash.
- **Why:** `persist` restores the stored array verbatim; the store has no knowledge of the current `DASHBOARD_WIDGETS` list unless `merge` repairs it.
- **Fix:** `normalizeOrder(order)` keeps known ids in saved order and appends missing ids; `merge` also filters `hiddenWidgets` to known ids and covers `undefined` from old states.
- **Evidence:** `src/stores/admin-store.ts` `normalizeOrder` + `merge`; typecheck 0.
- **Scope:** every persisted id list in a zustand `persist` store (`admin-store`, `admin-bookings-store`).

### L-061 · A global search result linked invoices by number, but the route param is the id
- **Kind:** my-mistake
- **Assumed:** `/admin/invoices/[id]` felt the invoice number (INV-2026-...) because the list column shows the number.
- **Happened:** the search dialog built `/admin/invoices/${invoice.number}`, which does not match any invoice in `byId(id)`, so the detail opened "Invoice not found".
- **Why:** the route file is `[id]` and `api.admin.invoices.byId` looks up `invoice.id`; the display number is a separate field. Bookings use the ref only because the booking route is `[ref]`.
- **Fix:** `searchAdmin` in `src/lib/mock/build-admin.ts` now uses `/admin/invoices/${invoice.id}` (bookings stay on `${booking.ref}`).
- **Evidence:** diff of `src/lib/mock/build-admin.ts`; QA invoice detail opened from search returned 200.
- **Scope:** any href built for a dynamic admin route; check the route segment name before picking the display field.

### L-062 · An edit dialog prefilled from a list row needs the real field, not the count
- **Kind:** my-mistake
- **Assumed:** `AdminStayRow` had everything the stay edit dialog needed because the table shows stars, rating and an amenities count.
- **Happened:** the edit form could only prefill `amenities: []` from `amenitiesCount`, so saving an edit wiped every amenity.
- **Why:** the list row carried `amenitiesCount: number` only; the edit form posts the full `amenities: string[]`.
- **Fix:** added `amenities: string[]` to `AdminStayRow` in `src/lib/schemas/admin.ts` and filled it in `listAdminStays`.
- **Evidence:** `src/lib/mock/build-admin-catalog.ts` `listAdminStays`; `StayDialog` prefills `initial.amenities.join(", ")`.
- **Scope:** every edit dialog that opens from a list row instead of a detail fetch.

### L-063 · Rebuilding a message file from git HEAD dropped uncommitted Phase 7 namespaces; a shallow dict update dropped nested keys
- **Kind:** my-mistake
- **Assumed:** a small script that loads the message JSON and updates a few keys was safe; later, when a fix script reloaded the file from `git show HEAD:`, the uncommitted work would be kept.
- **Happened:** the first script used `node[last].update(value)` (shallow), which replaced whole `dashboard.actions` / `bookings.columns` objects and wiped `title`, `refund`, etc.; QA printed raw keys (`admin.dashboard.actions.title`). The repair script then started from `git show HEAD:messages/en.admin.json`, which did not contain the uncommitted `ops`, `tours`, `invoices`, `payments`, `refunds` namespaces, so they disappeared from the working tree.
- **Why:** `dict.update` replaces nested dicts instead of merging, and HEAD was the last commit before ~700 keys of Phase 7 messages were added. The old values were recovered from earlier session records, but only after a slow search.
- **Fix:** deep-merge updates into the existing working file (`json.load` of the working copy, never from HEAD when the file has uncommitted keys), verify with `git diff --stat` and a raw-key grep, and check both `en` and `fa`. Restored the lost namespaces (`ops`, `tours`, `payments`, `refunds`, `invoices`) and the new keys.
- **Evidence:** `git diff --stat messages/` showed 1249-line churn after the bad script; after the restore all admin namespaces exist and `pnpm build` → 0.
- **Scope:** any script that edits `messages/*.json` or other files with uncommitted work.

### L-064 · The App Router restores a cached route's component state after router.push, so the detail page returned on its old tab
- **Kind:** not-in-docs
- **Assumed:** saving the edit form with `router.push("/admin/bookings/[ref]")` mounts a fresh detail page on the default Overview tab.
- **Happened:** after QA visited the Payments and Activity tabs, clicked Edit booking, saved and landed on `/admin/bookings/KRN-8H4T2Q`, the page still showed the Activity tab. The Overview-only "Edit customer" button was missing and Playwright waited 30s: `waiting for getByRole('button', { name: 'Edit customer', exact: true })`. A fresh load of the same URL showed the button.
- **Why:** the Next.js App Router keeps the visited segment in the client router cache and restores its component state on back/forward-style navigation, so `useState("overview")` was not re-initialised.
- **Fix:** in QA, click the Overview tab before asserting overview panels (or reset tab state when the record id changes). The app keeps the user's last tab; the test was wrong.
- **Evidence:** debug run visiting Payments → Activity → Edit → Save printed BUTTONS without "Edit customer" and main text starting `Activity | Booking updated`; clicking Overview restored the button; typecheck 0.
- **Scope:** every tabbed detail route reached again through `router.push` or back/forward; QA scripts for tabbed views.

### L-065 · Admin modules whose message namespace was never added render raw keys and log MISSING_MESSAGE only in the browser
- **Kind:** my-mistake
- **Assumed:** The admin catalog and customers modules were translated because their dialogs and forms worked and the build passed.
- **Happened:** Visiting /admin/destinations, /admin/extras, /admin/stays, /admin/customers, /admin/customers/segments and /admin/customers/[id] showed text like admin.destinations.lede and admin.customers.columns.name; the browser console logged MISSING_MESSAGE: admin.destinations.columns.name (en). Build and typecheck stayed green. Only ~10 keys existed per namespace (actions, form); the list, KPI, detail and segment keys were absent in both en and fa. admin.tours.review.missing* was also absent.
- **Why:** next-intl resolves keys at render time in the client; a build only checks keys used by server components (generateMetadata). The Phase 7 catalog/customers work added components without adding their message keys, and the earlier QA script did not assert raw keys on those routes.
- **Fix:** Added all missing keys (about 90) for both locales with a deep-merge script (L-063) into messages/en.admin.json and messages/fa.admin.json, and added admin.tours.review.missing* messages. qa:links now fails on console MISSING_MESSAGE; qa:screens fails on raw keys in the main text.
- **Evidence:** A crawl of every registry route in en and fa printed 80 unique missing keys before the patch and zero after; pnpm build stderr had 0 MISSING_MESSAGE lines; pnpm qa:links and pnpm qa:screens re-run clean for those routes.
- **Scope:** any new admin/account module with next-intl; add keys for every state (list, empty, detail, validation) in every locale before QA.

### L-066 · A route declared in the route registry with no page folder returns 404 and only the link crawl catches it
- **Kind:** my-mistake
- **Assumed:** Every entry in src/config/routes.ts had a matching page, because the registry powers the sitemap and Demo Navigator.
- **Happened:** /admin/settings/email-templates/booking-confirmation returned 404 while /admin/settings/email-templates (the [section] page) was 200. The registry declared /admin/settings/email-templates/[id] with sampleParams id "booking-confirmation", but the app folder had only admin/settings/[section].
- **Why:** The registry and the app router tree are separate lists; nothing validates that every registry route has a page until a crawl visits it.
- **Fix:** Added src/app/[locale]/(admin)/admin/settings/email-templates/[id]/page.tsx rendering SettingsSectionView sectionKey="email-templates" (with generateStaticParams for the four template ids). qa:links now treats any non-200 registry route as a failure.
- **Evidence:** curl on the route returned 404 before, 200 after the new page; pnpm qa:links reported no 404 for any of the ~110 registry routes.
- **Scope:** every route registry + QA script; also fix hard-coded <a href="/admin/..."> links to use the locale-aware Link so the fa route keeps its prefix.

### L-067 · A prerender can exit 0 while its stderr is full of MISSING_MESSAGE for generateMetadata
- **Kind:** not-in-docs
- **Assumed:** pnpm build exit code 0 meant every message key resolved, since missing keys normally fail the build.
- **Happened:** pnpm build printed 327 lines of stderr including Error: MISSING_MESSAGE: admin.customers.title (fa) at generateMetadata for admin/customers/[id]/page.tsx, yet the command exited 0 and generated all 445 pages. admin.destinations.title, admin.extras.title, admin.stays.title and admin.customers.segments.title were missing the same way.
- **Why:** Next.js catches the error inside generateMetadata and falls back to the default title; the route still builds, so only stderr records it.
- **Fix:** Added the missing namespace title keys in both locales and grepped the build log for MISSING_MESSAGE (grep -o ... | sort -u) as part of the check.
- **Evidence:** pnpm build stderr had MISSING_MESSAGE lines before the patch, zero after; exit code was 0 both times.
- **Scope:** every Next.js build with next-intl metadata; inspect stderr, not only the exit code.

### L-068 · pnpm does not hoist transitive axe-core, so require.resolve('axe-core') fails; inject it from the .pnpm store
- **Kind:** tools
- **Assumed:** axe-core was available to require because node_modules/.pnpm contained axe-core@4.14.1.
- **Happened:** node -e "require.resolve('axe-core')" failed with Error: Cannot find module 'axe-core'; axe-core exists only at node_modules/.pnpm/node_modules/axe-core and node_modules/.pnpm/axe-core@4.14.1/node_modules/axe-core.
- **Why:** pnpm uses a strict node_modules layout and does not hoist transitive dependencies to the project root.
- **Fix:** scripts/qa/a11y.ts locates axe.min.js by scanning node_modules/.pnpm for a directory starting with axe-core@ and injects the file with page.addScriptTag; no new direct dependency was needed.
- **Evidence:** a crawl using the resolved axe.min.js reported 0 serious/critical violations on the routes checked; require.resolve failed before the scanner was added.
- **Scope:** any script that relies on a transitive dependency under pnpm.

### L-069 · An `sr-only` label inside a horizontal rail card escaped the rail and made the home page 3317px wide at 390px
- **Kind:** ui
- **Assumed:** `overflow-x-auto` on the tour rail clipped everything inside its cards, including the visually hidden tour title added for the link name.
- **Happened:** 12 `qa:screens` runs on `/` and `/fa` failed with horizontal overflow; `root.scrollWidth` was 3317 while `body.scrollWidth` stayed 390. A probe showed that hiding the rail section dropped `scrollWidth` to 390, and hiding the `span.sr-only` alone dropped it by 300px.
- **Why:** Tailwind `sr-only` is `position: absolute`. The rail card `article` had no `position`, so the span was positioned against the page, outside the `overflow-x-auto` rail, and stretched the document (same class of bug as L-049).
- **Fix:** added `relative` to the rail card `article` in `src/components/site/tour-rail.tsx` so the `sr-only` span is contained by the card's own `overflow-hidden`.
- **Evidence:** `qa:screens` went from 320/332 to 332/332 clean; `qa:a11y` stayed 130/130 clean; `pnpm build` passed.
- **Scope:** any `overflow-x-auto` / `overflow-hidden` rail whose cards contain `sr-only` or other absolutely positioned children; give the card `relative` (L-049).

### L-070 · One-level network wrapping left the admin console instant and deaf to the error switch
- **Kind:** my-mistake
- **Assumed:** `wrapAdapterWithNetwork` covered every adapter call, because it walks each namespace and wraps its methods (L-019).
- **Happened:** with the demo error rate at 100% (`karvan-demo-error-rate` = 1), `/admin/payments` still loaded 300 rows in under a second and no error panel appeared. `qa:states` failed 33 routes with "loading panel seen, but no error panel at 100% error rate"; the only LoadingPanel those routes showed was the SSR hydration placeholder (`!hydrated`).
- **Why:** the wrapper only walked one level into each namespace. `admin.payments.list` is an object inside `admin`, so `admin.payments` was copied through untouched; every admin call skipped the simulated latency and the error throw. Account namespaces (`messages.threads`) are one level deep, so they worked.
- **Fix:** `wrapAdapterWithNetwork` now walks the whole adapter recursively (`wrapObject`), keeping `resetDemoData` instant at the root, and calls each method with its own object as `this`. Added a unit test with a nested `admin.payments.list`.
- **Evidence:** `qa:states`: 81/81 routes clean (loading 78, error 78, empty 26/26); `wrapAdapterWithNetwork > wraps nested namespaces more than one level deep` passes; 133 tests.
- **Scope:** any adapter with nested namespaces (admin modules), the mock network wrapper, `qa:states`.

### L-071 · A named function passed to `page.evaluate` from a tsx script threw `__name is not defined`
- **Kind:** tools
- **Assumed:** `page.evaluate(inspectDurations)` in `scripts/qa/motion.ts` would run the same way the inline callbacks in `shared.ts` do.
- **Happened:** `pnpm qa:motion` crashed with `page.evaluate: ReferenceError: __name is not defined at inspectDurations`. The top-level function was serialised together with an esbuild `__name(...)` helper call, which does not exist in the page.
- **Why:** tsx runs esbuild with `keepNames`, which injects `__name` into named function declarations; arrow functions inside inline callbacks are left alone, which is why the other QA scripts worked.
- **Fix:** before `goto`, call `page.addInitScript({ content: "window.__name = window.__name || function (fn) { return fn; };" })` so the helper exists in the page. The alternative is to define the inspected function inside the evaluate callback.
- **Evidence:** `pnpm qa:motion` → `motion reduced: 121/121 clean`, key pages 9/9 under 1.0s, exit 0.
- **Scope:** every Playwright script run through `tsx` that passes a named function to `page.evaluate`.

### L-072 · MapLibre v6 loaded through a bundler failed with "Worker failed to load" until its worker file was served from `public/`
- **Kind:** tools
- **Assumed:** `import("maplibre-gl")` inside a client effect is enough; the bundler resolves MapLibre's own worker URL like the rest of the package.
- **Happened:** the map canvas and OSM tiles loaded, attribution showed, but the console logged `Error: Worker failed to load. Check that the worker URL is correct.` The map never fired `load`, so markers added in the `load` handler never appeared (`markers: 0`).
- **Why:** MapLibre v6 ships the worker as a separate file (`dist/maplibre-gl-worker.mjs`) and the bundled `new Worker(...)` URL does not resolve under Turbopack/Next.
- **Fix:** copy `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` to `public/maplibre/` and call `maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")` before creating the map in `src/components/site/tour-map-panel.tsx`.
- **Evidence:** browser probe on `/tours` Map view: no console errors, canvas true, 12 OSM tiles fetched, price markers visible in the screenshot; `pnpm typecheck` and `pnpm build` pass.
- **Scope:** any bundler-loaded MapLibre v6 client; check console errors and count fetched tiles and rendered markers, not just the canvas.

### L-073 · `export const runtime = "nodejs"` broke the build under Cache Components
- **Kind:** nextjs
- **Assumed:** a new PDF route at `/api/itinerary/[slug]` should declare `export const runtime = "nodejs"` because `@react-pdf/renderer` and `process.cwd()` font reads need Node.
- **Happened:** `pnpm build` failed: `Route segment config "runtime" is not compatible with nextConfig.cacheComponents. Please remove it.`
- **Why:** Next 16 with `cacheComponents: true` rejects route segment config exports; route handlers already run on the Node runtime by default.
- **Fix:** deleted the `runtime` export from `src/app/api/itinerary/[slug]/route.ts`; the route uses `request.url` and `params` at request time. `pnpm build` then passed.
- **Evidence:** `GET /api/itinerary/kyoto-autumn-lanterns?locale=en` → `200 application/pdf 14377 bytes`, `locale=fa` → `200 application/pdf 21371 bytes`, unknown slug → `404`; build exit 0 with 0 `MISSING_MESSAGE`.
- **Scope:** any route handler added to a Cache Components project; read Next's error text before adding segment config.

### L-074 · A lazy-mounted mobile menu closed itself on mount because its pathname effect fired on first render
- **Kind:** my-mistake
- **Assumed:** `MobileMenu` could load with `next/dynamic` and keep its existing `useEffect(() => setOpen(false), [pathname, setOpen])` route-change guard.
- **Happened:** the menu now mounts only when `mobileMenuOpen` is true, so the effect ran immediately on first mount and set `open` to false before the sheet could render; tapping the hamburger flashed and closed.
- **Why:** the old component was always mounted (with `open` false) and the effect only re-ran when `pathname` changed. Mounting lazily turns the initial effect run into a close on open.
- **Fix:** remember the path seen at mount in a ref (`lastPath = useRef(pathname)`) and only call `setOpen(false)` when `pathname` differs from it (`src/components/site/mobile-menu.tsx`).
- **Evidence:** browser probe after the change: mobile menu sheet stays open on tap and closes after navigating; 133 tests pass (`shell.test.tsx` MobileMenu suite).
- **Scope:** any overlay moved behind a store-gated conditional render or `next/dynamic` that has a route-change or focus effect.

### L-075 · The mock adapter's seeded database kept ~300 KB gz in the client bundle until the browser called a server route
- **Kind:** not-in-docs
- **Assumed:** marking pages as client components was enough to isolate demo data; the mock adapter only ran in the browser.
- **Happened:** `pnpm qa:perf` measured 489–540 KB gz first-load JS; the seeded db (`@faker-js/faker` + builders) was pulled in by every client view through `api` and `mockAdapter`.
- **Why:** `src/lib/api/client.ts` imported `mockAdapter` statically, and any import from a `"use client"` file becomes part of the client graph, including the whole seeded database and faker.
- **Fix:** `api` is now a callable proxy: in the browser it sends `POST /api/data/<namespace>/<method>` (after `throughMockNetwork` so the latency and error toggle still work) to a catch-all route handler that calls `mockAdapter` on the server; on the server (SSR) it dynamically `import()`s `mockAdapter` directly (D-038).
- **Evidence:** after the split, first-load JS fell from ~500 KB gz to 226 KB gz (`pnpm qa:perf`); `POST /api/data/announcement/current` returns the countdown JSON; 133 tests pass with `KARVAN_MOCK_INSTANT=1`.
- **Scope:** any client-imported service layer that wraps a large in-memory mock or seeded dataset.

### L-076 · Demo mutations sent to the server gateway were lost because `local-overlay.ts` returned `localStorage` in a route handler
- **Kind:** my-mistake
- **Assumed:** moving `mockAdapter` to a route handler would keep `resetDemoData`/overlay writes working because the handlers still run the same code.
- **Happened:** in Node there is no `window.localStorage`, so overlay reads/writes in `/api/data` would throw or be skipped (the browser had been the only place the overlays ran before).
- **Why:** `src/lib/mock/local-overlay.ts` reads `window.localStorage`; jsdom tests provide it, a Node route handler does not.
- **Fix:** `storage()` returns a module-level `Map`-backed `memoryStorage` when `window` is undefined, so demo mutations persist in the server process for the life of the server; browser/jsdom still use `localStorage`.
- **Evidence:** `POST /api/data/...` mutation followed by a read returned the updated row; `KARVAN_MOCK_INSTANT=1 pnpm test:run` 133/133; `src/lib/mock/local-overlay.ts`.
- **Scope:** any localStorage overlay reached from a server route handler or SSR; keep a memory fallback for Node.

### L-077 · @react-pdf/renderer overlapped the PDF title and summary until each text style set an explicit lineHeight
- **Kind:** not-in-docs
- **Assumed:** `lineHeight: 1.5` on the page style would apply to the brand, title and summary texts in the Vazirmatn PDF.
- **Happened:** in the rendered PDF (PDF.js in Chrome, en and fa) the 22pt title sat on top of the first summary line (`Kyoto in Autumn: Lanterns & Maple` over `Eight days through…`); `pdftotext` extracted the text correctly, so only the picture revealed it.
- **Why:** with the embedded Vazirmatn TTF, per-text font sizes without an explicit `lineHeight` fall back to a tight default box in `@react-pdf/renderer`, and the page style did not carry through to the inline text boxes.
- **Fix:** set an explicit `lineHeight` and top margin on each header text style (`brand 1.4`, `title marginTop 6 / lineHeight 1.4`, `summary marginTop 5 / lineHeight 1.6`, `dayTitle lineHeight 1.5`) in `src/lib/pdf/itinerary.tsx`.
- **Evidence:** PDF.js render of `GET /api/itinerary/kyoto-autumn-lanterns?locale=en|fa` before the fix showed the overlap; after the rebuild the rendered PNGs (`.cache/qa/pdf-en.png`, `pdf-fa.png`) show separate lines for both locales; 1 page A4 both.
- **Scope:** every `@react-pdf/renderer` document using a custom TTF; verify by rendering to an image, not by text extraction.

### L-078 · next/font preloaded Geist Mono and Vazirmatn on English pages that never render them
- **Kind:** newer
- **Assumed:** declaring `Geist_Mono` and `Vazirmatn` in the root layout with `preload` left at its default cost nothing on English pages.
- **Happened:** the home page preloaded six woff2 files (~178 KB) before first paint, including the mono face (unused above the fold) and the Arabic Vazirmatn subset used only on Persian pages; LCP competed with those requests.
- **Why:** `next/font/google` emits `<link rel="preload">` for every font declared in the module unless `preload: false` is set, independent of whether any rendered element uses the family.
- **Fix:** `Geist_Mono` `preload: false`; `Vazirmatn` `subsets: ["arabic"]` and `preload: false` in `src/app/[locale]/layout.tsx`; also set `images.qualities: [55, 75]` in `next.config.ts` and pass `quality={55}` for the hero (`KarvanImage` now takes `quality`).
- **Evidence:** `pnpm qa:perf` after the change still lists the Arabic fonts but they start after LCP candidates and no mono preload remains; home resource probe shows hero image 123 KB at q=75 (q=55 returns 400 unless listed in `images.qualities`).
- **Scope:** any Next 16 layout declaring multiple `next/font` families; check `<link rel="preload" as="font">` in the served HTML.

### L-079 · After moving data to a server route, QA timing assumptions (fixed waits, animation = transition) became wrong
- **Kind:** tools
- **Assumed:** `qa:states` waiting 1100 ms after typing in an admin search and `qa:motion` sampling key pages 900 ms after `domcontentloaded` would still be settled once `api` calls left the browser.
- **Happened:** `qa:states` failed 4 admin routes with "empty: no empty state after nonsense search" (the 250 ms search debounce + 150-600 ms mock latency + HTTP round trip to `/api/data` finished after the fixed wait), and `qa:motion` failed 5 key pages with `longest=2.00s` because the loading skeleton's `animate-pulse` (Tailwind default 2s infinite) was still on screen. A later run exposed the checkout hold-timer dot (`animate-pulse`) as an infinite animation that `inspectDurations` counted as a 2s transition, although the script header says the normal pass checks transitions and only reports infinite animations as info.
- **Why:** the browser gateway adds a network round trip after the designed mock latency, so page data is ready later than before; and computed `animationDuration` was folded into `maxDuration` in both motion passes.
- **Fix:** `qa:states` waits for `[data-empty-state]` (5s timeout) instead of a fixed delay; `qa:motion` waits for `networkidle` (8s cap) in the normal pass and uses a separate `maxTransition` (transition-duration only) for the normal pass; the reduced-motion pass still checks both animation and transition durations and rejects any infinite animation.
- **Evidence:** `qa:states` 81/81 clean; `qa:motion` reduced 121/121 clean, normal 9/9 under 1.0s, exit 0 (`/checkout` longest 0.26s, infinite=1 reported as info); `qa:a11y` 130/130 after adding the QR `title`/`aria-label`.
- **Scope:** Playwright QA scripts that rely on fixed waits or on distinguishing animations from transitions after a data-layer change.

### L-080 · A strict motion audit must fail infinite animations; fix the component, not the test (supersedes the `maxTransition` part of L-079)
- **Kind:** my-mistake
- **Assumed:** in L-079 I made the normal-motion pass measure only `transition-duration` so the `/checkout` hold-timer dot (`animate-pulse`, 2s infinite) would no longer fail the audit.
- **Happened:** that weakened the check: an infinite animation on a key page now passed as "info" even though the script header said the normal pass fails on anything over 1.0s. The honest problem was the component: Tailwind's `animate-pulse` is `2s` with `animation-iteration-count: infinite`, and the hold-timer dot is on screen the whole checkout, so it never settles.
- **Why:** Tailwind's built-in `pulse` keyframe is infinite by design; any steady-state use of it (not a transient loading skeleton) is a permanent animation. `getComputedStyle(el).animationDuration` is 2s and `animationIterationCount` is `infinite`, so a strict pass that folds animation into the longest duration fails it.
- **Fix:** added a finite keyframe in `src/styles/globals.css` (`--animate-hold-pulse: hold-pulse 0.9s var(--ease-karvan) 1`, opacity + scale, one iteration) and used `animate-hold-pulse motion-reduce:animate-none` on the dot with `key={secondsLeft}` so the 0.9s pulse restarts on each countdown tick — a heartbeat with no infinite animation. `scripts/qa/motion.ts` is strict again: the normal pass measures `maxDuration` (animation + transition) and fails when it exceeds 1.0s **or** when `infinite` is non-empty; the `networkidle` wait stays because the loading skeletons' pulse is transient.
- **Evidence:** `pnpm typecheck` 0, `pnpm lint` 0 errors, `pnpm build` 0 (0 `MISSING_MESSAGE`); `QA_BASE=http://localhost:3005 pnpm qa:motion` → `motion reduced: 121/121 clean`, `motion normal (key pages): 9/9 under 1.0s with no infinite animation`, `/checkout longest=0.90s infinite=0`, exit 0.
- **Scope:** `scripts/qa/motion.ts`, `src/components/checkout/hold-timer.tsx`, `src/styles/globals.css`; any steady-state indicator that uses `animate-pulse` or another infinite utility.

### L-081 · Pixabay API key is shown inline on its docs page after login; Unsplash sign-up is blocked from Iran
- **Kind:** not-in-docs
- **Assumed:** Unsplash or Pexels keys were the only practical way to fill the remaining 235 image slots.
- **Happened:** Unsplash did not allow sign-up from the user's network (Iran); Pexels says "New API key issuance is currently paused and cannot be requested"; the keyless Openverse/Wikimedia providers filled under 20% and were throttled.
- **Why:** geo blocking and provider policy; Pixabay shows the personal key in the `key (required)` row of https://pixabay.com/api/docs/ once logged in, with a limit of 100 requests per 60 seconds.
- **Fix:** added `fromPixabay` in `scripts/images/fetch.ts` (env `PIXABAY_API_KEY`) with `pixabayThrottle()` keeping 700 ms between requests; the key goes in `.env.local` (git-ignored) and is never printed.
- **Evidence:** `IMAGES_SLOTS=dest-bali-1 pnpm images:fetch` → `OK dest-bali-1 · pixabay · Pixabay Content License`; full run filled 233 + 2 retries → `pnpm images:build` wrote 267 images; `pnpm images:sheets` wrote 8 contact sheets; `docs/CREDITS.md` has 267 credits.
- **Scope:** `scripts/images/fetch.ts`, `.env.local`, `.env.example`, `scripts/images/credits.ts`.

### L-082 · The quality gate rejects any title containing "map", so a query with "map" can never match
- **Kind:** my-mistake
- **Assumed:** the `system-maintenance` query "compass map on wooden table" would return a compass photo whose tags pass the gate.
- **Happened:** every candidate printed `skip system-maintenance: looks like a file name or a graphic`; the slot stayed MISSING after both queries.
- **Why:** `REJECT_TITLE` in `scripts/images/quality.ts` includes `/\b(logo|watermark|screenshot|scan|poster|cover art|map|diagram|chart)\b/i`. Matching Pixabay tags contain "map", so the relevance rule (need a query keyword in the tags) and the reject rule contradicted each other.
- **Fix:** changed the manifest query to "compass on wooden table" with fallbacks "old compass travel" and "compass navigation"; reran the slot.
- **Evidence:** `IMAGES_SLOTS=system-maintenance pnpm images:fetch` → `OK system-maintenance · pixabay · Pixabay Content License`; lock file has 267 entries.
- **Scope:** `scripts/images/manifest.ts`, `scripts/images/quality.ts`; any slot query that uses a rejected word.

### L-083 · eslint react-hooks/set-state-in-effect rejects loading localStorage in a mount effect; use useSyncExternalStore
- **Kind:** not-in-docs
- **Assumed:** reading saved data from `localStorage` in a `useEffect(() => { setSaved(JSON.parse(...)); setLoaded(true); }, [])` was the normal hydration-safe pattern.
- **Happened:** `eslint src/components/site/tour-filters.tsx` failed with `react-hooks/set-state-in-effect: Calling setState synchronously within an effect can trigger cascading renders`.
- **Why:** the React 19 eslint plugin flags synchronous setState in effects; this project's lint must stay at 0 warnings, so an effect-based read of browser storage is not allowed.
- **Fix:** added a tiny module store for saved searches (cache + `window.addEventListener("storage")`) and read it with `React.useSyncExternalStore(subscribe, read, () => EMPTY)`, the same pattern the recently-viewed rail and preset provider already use; writes go through a helper that updates the cache and notifies listeners.
- **Evidence:** `pnpm exec eslint src/components/site/tour-filters.tsx` exit 0; `pnpm typecheck` exit 0 after the change.
- **Scope:** any client component that reads localStorage or another browser API for initial state (`.eslintrc` here: eslint-config-next 16.5.1, react 19.3.1).

### L-084 · react-hooks/purity flags Date.now inside a click handler defined in the component body; use a ref counter for new ids
- **Kind:** not-in-docs
- **Assumed:** `Date.now()` inside an `onClick` handler (e.g. for a new block id) runs only on user input, so the purity rule would not apply.
- **Happened:** `eslint src/components/admin/email-template-editor.tsx` failed with `react-hooks/purity: Cannot call impure function during render. Date.now is an impure function` on `id: \`blk-${Date.now().toString(36)}-...\`` inside `addBlock()`.
- **Why:** the React Compiler lint rules treat any function created in the component body as render code, even event handlers, so impure calls like `Date.now()` or `Math.random()` are rejected there.
- **Fix:** replaced the timestamp with a `const blockSeq = React.useRef(0)` counter: `id: \`blk-new-${blockSeq.current++}-${current.blocks.length}\``.
- **Evidence:** `pnpm exec eslint src/components/admin/email-template-editor.tsx` exit 0; `pnpm typecheck` exit 0.
- **Scope:** client components with generated ids or other impure calls inside handlers (react 19.3.1, eslint-config-next 16.5.1).

### L-085 · `useSyncExternalStore` snapshot that parses JSON into a fresh object crashes the page on the next state change
- **Kind:** bug
- **Assumed:** `useSyncExternalStore(subscribeConsent, () => JSON.parse(localStorage.getItem(KEY)))` was fine because the stored string rarely changes.
- **Happened:** in production, clicking “Essential only” on the cookie banner replaced the home page with the error boundary (`Something broke`, React error #185). Before any decision the snapshot was `null` (stable), so the bug only appeared after saving consent. The effect: every page click looked dead because the crash unmounted the tree.
- **Why:** React compares snapshots with `Object.is`. `readConsent()` returned a new parsed object on every call, so after consent was stored React saw a changed snapshot on every render and looped until error #185 (same class as L-046).
- **Fix:** make the snapshot the raw localStorage string (`readConsentRaw()`), then `React.useMemo` the parsed object from it in `src/components/site/cookie-consent.tsx`.
- **Evidence:** `pnpm build` exit 0; Playwright on `pnpm start` clicked “Essential only” on home, tours, destinations and admin pages with no page errors and all later interactions worked.
- **Scope:** every `useSyncExternalStore` snapshot that returns a parsed object or array; return a primitive string or a cached reference.

### L-086 · MapLibre marker root with Tailwind `hover:scale-*` jumps away from the pointer and swallows clicks
- **Kind:** bug
- **Assumed:** putting `hover:scale-125 transition-transform` on the `<button>` passed as MapLibre `Marker({ element })` only grew the dot on hover.
- **Happened:** real mouse clicks on a destination marker never fired (events hit the canvas instead). The marker alternated between 14px and 18px and jumped ~175px between frames, so Playwright reported “element is not stable”. Programmatic `element.click()` worked, which hid the problem in the first check.
- **Why:** MapLibre uses the given element itself as the positioned root and sets its inline `transform: translate(-50%,-50%) translate(x,y)`. Tailwind v4 `scale-*` sets the individual `scale` property, which also scales that translate; hovering moved the dot out from under the pointer, un-hovered it, moved it back, and looped.
- **Fix:** keep the root button free of transform/transition classes; put size, colour and `group-hover:scale-*` on an inner `<span>` dot, and mark selection with `data-active` plus `zIndex` (`src/components/site/destination-explorer-map.tsx`).
- **Evidence:** Playwright real mouse click on “Amalfi Coast” opened the card, set `data-active=true`, zoom moved the marker, no console errors; 31 compact markers on All.
- **Scope:** any DOM element handed to a map/positioning library that owns its `transform` (MapLibre markers, popups, drag handles).

### L-087 · An absolutely positioned overlay with `left:50%; transform:translateX(-50%)` centers on the nearest positioned ancestor, not the viewport
- **Kind:** my-mistake
- **Assumed:** the mega-menu panel (width `min(1040px, 92vw)`) would be centered on the viewport, so all three columns would show.
- **Happened:** in the browser the Destinations and Tours panels started at `x=-235.5` and their first columns were off-screen; Playwright measured `panel box: {"x":-235.5625,"width":1040}`. The "missing" options were just clipped.
- **Why:** the panel's nearest positioned ancestor was the trigger's `<li className="relative">`, not the header. `left:50%` resolves against that narrow li, so centering a 1040px panel on a ~100px trigger pushes it left out of view.
- **Fix:** make the header's inner container the positioned ancestor (`relative` on the `mx-auto flex ... max-w-[1320px]` div) and remove `relative` from the nav `<li>`s in `src/components/site/mega-menu.tsx`. Panel now measures `{"x":120,"width":1040}` with all 3 columns visible.
- **Evidence:** Playwright before `{x:-235.56,...}` and after `{x:120,...}`; 3 columns x 4/4/4 (Destinations) and 3 x 3/3/3 (Tours) items; `pnpm typecheck`, `eslint` on the two files and `pnpm build` all exit 0.
- **Scope:** `src/components/site/site-header.tsx`, `src/components/site/mega-menu.tsx`; any overlay centered with `translateX(-50%)`.

### L-088 · Calling `closeNow()` inside a `useEffect` keyed on `!open` kills hover intent during the open transition
- **Kind:** my-mistake
- **Assumed:** syncing the parent `open` state back into the hover-intent hook by calling `intent.closeNow()` in an effect that runs when `!intent.open` would cleanly close the panel on hover leave.
- **Happened:** the panel either stayed open forever or closed immediately; hovering a trigger set `aria-expanded` true but moving the pointer away never cleared it, so the mega-menu would not auto-close.
- **Why:** during the open transition `intent.open` is still `false` on the first render while the parent has just set `open=true`; the effect fired `closeNow()`, which cleared the open timer and forced `intent.open` back to `false`, racing the hover intent before the parent re-rendered. The hook and the parent state fought each other.
- **Fix:** remove the `open -> intent` sync effect entirely. Sync only `intent.open -> parent` (`if (intent.open) onOpen()`). Handle closing on hover leave with a `wasIntentOpen` ref that calls `onClose()` when intent goes from open to closed while `open` is true; keep Escape and blur handlers calling `intent.closeNow()` + `onClose()`. (`src/components/site/mega-menu.tsx`, `src/components/site/use-hover-intent.ts`)
- **Evidence:** Playwright: hover opens trigger (`aria-expanded` true after 200ms); moving the pointer away clears it (`aria-expanded` false after 300ms); panel box `{x:120,width:1040}` with 3 columns; `pnpm typecheck`, `eslint` on the two files, and `pnpm build` all exit 0.
- **Scope:** `src/components/site/mega-menu.tsx`, `src/components/site/use-hover-intent.ts`; any parent/child state sync between a hover-intent hook and a controlled open flag.
