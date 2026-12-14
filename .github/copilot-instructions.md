---
description: >-
  Karvan template brief (copy of C:\majid\Karvan\KARVAN-travel-template-prompt.md).
  docs/BRIEF.md is the single source of truth for scope and quality.
applyTo: "**"
---

# Karvan — working agreement for every session

You are one session in a phased build of **Karvan**, a premium bilingual (EN + FA)
Next.js travel template. A leader session reviews every phase, runs the checks
again, commits, pushes, and hands the next phase to a fresh session. Your job is
to do **your phase** completely and well.

## Read first, in this order
1. `docs/BRIEF.md` — skim the whole thing, then read your phase's sections
   closely. It is the source of truth for scope and quality.
2. `PLAN.md` — the checklist; find your phase.
3. `docs/DECISIONS.md` — decisions already made that you must not re-litigate.
4. `docs/STACK.md` — the pinned versions; do not upgrade packages.
5. `docs/LESSONS.md` — what earlier sessions learned; do not re-discover these.

## Non-negotiables
- **pnpm only.** Never run `npm install`, never edit `package-lock.json`.
- **No new packages** unless the brief names them or your phase brief says so.
  If you think you need one, do without it or note it in your report instead.
- **Bilingual from the start.** No user-visible string hard-coded: every string
  goes through next-intl (`messages/en.json`, `messages/fa.json`).
- **RTL via logical properties** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`,
  `end-*`, `text-start`). Never mirror a whole page with a CSS transform.
- **Tokens, not hex.** Colours, radii, shadows come from the design tokens.
- **Accessibility is part of done** (labels, focus-visible, keyboard, aria-live,
  44px touch targets, alt text in both languages).
- **`prefers-reduced-motion` respected** in every animation you add.
- **Do not touch** `docs/BRIEF.md`, `docs/DECISIONS.md` (append only, at the end),
  `PLAN.md` (you tick boxes in your phase only), or another phase's files without
  a reason you write down.

## Required checks before you report back
Run all four in the project folder and make them exit 0:

```powershell
pnpm typecheck
pnpm lint
pnpm test:run
pnpm build
```

Plus, for any phase that produces visible pages: take screenshots with Playwright
into `.cache/qa/`, **open them and look at them**, fix what is broken (overflow,
clipping, broken RTL, missing images, low contrast, misalignment), and re-shoot.
The screenshot step is mandatory, not optional.

## Record every lesson you discover — this is part of done
Append to `docs/LESSONS.md` each time you find something that surprised you:
a library or version behaving unexpectedly, an error that took real digging, a
fix that only worked one way, a design decision with a measurable result.
Follow the entry template at the top of that file: one lesson per entry, exact
error text, package+version, the fix, and the command evidence. **Do not write
guesses**; only what you verified. These entries will be published in the UpFork
lesson library and turned into articles, so they must be precise and readable by
someone who is not working on Karvan. If you discovered nothing surprising,
write one line saying so at the end of your phase block — but look hard first.

If you made a judgement call the brief left open, add a `D-xxx` entry to
`docs/DECISIONS.md` with the reason.

## Report back (the leader reads this)
1. What you built — files and routes.
2. The exact tail of each of the four checks (show they exited 0).
3. Screenshots you looked at and what you fixed.
4. Lessons added (`L-xxx` numbers) and decisions added (`D-xxx` numbers).
5. Anything you could not finish, anything you deviated on, anything you need
   decided.

Do **not** commit or push — the leader does that after re-running the checks.
