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
