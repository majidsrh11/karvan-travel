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
- **Providers**, in order: **Openverse** (commercial + modification allowed,
  no key) then **Wikimedia Commons** (CC0 / PD / CC BY / CC BY-SA, no key).
  The Unsplash and Pexels adapters are described in `docs/DECISIONS.md` (D-004)
  but disabled — no keys on this machine.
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

**Status after Phase 8: still partially populated — documented, not hidden.**

- **32 of 267 slots** have files (`public/images/<slot>.avif` + `.webp`),
  metadata in `src/lib/mock/image-meta.json`, and rows in `docs/CREDITS.md`.
  Filled: the 6 home heroes (`hero-1` … `hero-6`), the Kyoto and Tokyo
  destinations galleries, Bali, Ha Long Bay, Maldives, Jaipur and Kerala,
  plus `dest-santorini-1` from the Phase 8 retry (32 credits total).
- The remaining **235 slots** are declared in the manifest but have **no
  file**. A full sequential retry on 2026-12-30 filled only 1 of the 236
  missing slots (the keyless providers' results mostly fail the quality gate:
  too small or file-name titles), and 4 parallel requests were throttled to
  0 fills — so the fill still needs Unsplash/Pexels keys. They are listed in the contact sheets as `MISSING` with a red
  outline, and components render the branded placeholder (D-011, D-019).
- Why Phase 8 did not fill them (D-032):
  1. the keyless providers take roughly 6 images in 4 minutes on this network,
     so a full fill is a multi-hour network job;
  2. Openverse's coverage of mood phrases is poor; queries must be concrete
     place names (L-013);
  3. Wikimedia's search API was throttling during the Phase 2 run.
- The QA screenshot set in `.cache/qa/` and `marketing/screenshots/` was taken
  with these placeholders in place — the state is visible, not concealed.

Do not report the template as fully photographed while slots are missing; the
`MISSING` markers in the contact sheets and this count are the honest inventory.
To finish the fill: add `UNSPLASH_ACCESS_KEY` or `PEXELS_API_KEY` to
`.env.local`, re-probe Wikimedia, then run `pnpm images:all` and open every sheet.

## Notes for the remaining fill

1. **Queries must be concrete place names.** "Isfahan Naqsh-e Jahan Square",
   "Kyoto Fushimi Inari torii", "Santorini Oia caldera" work; mood phrases do
   not. The hero queries were rewritten this way in Phase 2.
2. **Hero minimum is 2000px.** A 2400px minimum rejected every usable Petra
   candidate in this phase.
3. **Re-probe Wikimedia later**; if it still throttles, add an Unsplash or
   Pexels key to `.env.local` and enable those adapters.
4. **Check dominant colour** in `image-meta.json` as a smell test: a
   destination "cover" with `#e8e8e8` (near-white) or `#080818` (near-black)
   is probably a graphic or a night shot, not a landmark.
5. **Look at every sheet.** `pnpm images:sheets` then open
   `.cache/contact-sheets/index.html`.

## Licensing

Every slot must carry `author`, `license`, `licenseUrl` and `sourceUrl` in the
lock file; `docs/CREDITS.md` and the `/credits` page are generated from it.
Demo photography is for preview only — say so in the README (brief §6.5).
