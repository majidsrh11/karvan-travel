# Karvan — Images

How photography gets into this template, what is in the repo today, and what is
still missing. Read this before touching `public/images/` or the manifest.

## Pipeline

```powershell
pnpm images:fetch    # 1. find one photo per slot, write the lock + credits
pnpm images:build    # 2. sharp → AVIF + WebP in public/images, meta in src/lib/mock/image-meta.json
pnpm images:sheets   # 3. labelled contact sheets in .cache/contact-sheets/
pnpm images:all      # all three
```

- **Slots** are declared in `scripts/images/manifest.ts`, generated from the
  seeded database so ids always match what components ask for: destination
  galleries, tour galleries, stays, extras, journal covers, auth screens,
  system pages and about. Currently **267 slots**.
- **Providers**, in order: **Unsplash**, **Pexels**, **Pixabay** (keys in
  `.env.local`: `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY`),
  then **Openverse** and **Wikimedia Commons** (no key). Pixabay requests are
  throttled to one every 700 ms (limit is 100/min).
- **Raw downloads** go to `.cache/images-raw/` (git-ignored). The chosen
  candidate per slot, with licence and attribution, is written to
  `scripts/images/images.lock.json`. Re-running only fills gaps.
- **Output**: `public/images/<slot>.avif` and `.webp`, heroes capped at 2400px,
  everything else at 1600px, quality 70.
- **Metadata**: `src/lib/mock/image-meta.json` — dimensions, 16px blur
  placeholder, dominant colour, focal point, alt text (EN + FA) and the credit.

## The quality gate (why it exists)

`scripts/images/quality.ts` rejects a candidate before download when:

- it is narrower than the slot's minimum,
- the aspect ratio does not suit the slot (landscape / portrait),
- the title looks like a camera file (`DSC7675`, `426A0864`, `IMG_`),
- the title mentions a logo, screenshot, map, diagram or collage,
- there is no identifiable author,
- **no** meaningful keyword of the query appears in the title or tags.

This exists because the first run accepted a **night street scene** for a
desert query and an image literally titled `426A0864`; both were caught only by
opening the contact sheet. The gate has seven unit tests
(`scripts/images/quality.test.ts`).

**The gate proves relevance, not correctness.** It cannot tell whether a
correctly-titled photo is a good photograph. A human must still open the
contact sheets — that is the rule in the brief (§6.3) and the reason the sheets
are HTML you can open rather than a table of dimensions.

## What is actually in the repo now

**Status: fully populated — 267 of 267 slots.**

- Every slot has `public/images/<slot>.avif` + `.webp`, a row in
  `src/lib/mock/image-meta.json`, and a credit in `docs/CREDITS.md`.
- Filled on 2026-12-31 through the **Pixabay** API (key in `.env.local`,
  git-ignored). The 32 slots from Phase 2/8 were kept; the remaining 235 were
  fetched in one run and `system-maintenance` after its query was fixed
  (L-082).
- The QA screenshot set in `.cache/qa/` and `marketing/screenshots/` was taken
  before this fill and still shows some branded placeholders.
- Contact sheets may contain a few wrong photos: the quality gate proves
  relevance, not good composition (L-081). Review `.cache/contact-sheets/`
  before publishing.

## Notes for future refills

1. **Queries must be concrete place names.** "Isfahan Naqsh-e Jahan Square",
   "Kyoto Fushimi Inari torii", "Santorini Oia caldera" work; mood phrases do
   not. The hero queries were rewritten this way in Phase 2.
2. **Hero minimum is 2000px.** A 2400px minimum rejected every usable Petra
   candidate in this phase.
3. **Queries must not include words the gate rejects** (`map`, `logo`,
   `chart`, `diagram`, `screenshot`): matching photos would be rejected too.
   Use a related noun instead (L-082).
4. **Check dominant colour** in `image-meta.json` as a smell test: a
   destination "cover" with `#e8e8e8` (near-white) or `#080818` (near-black)
   is probably a graphic or a night shot, not a landmark.
5. **Look at every sheet.** `pnpm images:sheets` then open
   `.cache/contact-sheets/index.html`.

## Licensing

Every slot must carry `author`, `license`, `licenseUrl` and `sourceUrl` in the
lock file; `docs/CREDITS.md` and the `/credits` page are generated from it.
Demo photography is for preview only — say so in the README (brief §6.5).
