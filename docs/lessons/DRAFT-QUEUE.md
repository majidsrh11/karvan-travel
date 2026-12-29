# UpFork draft queue

Ordered list of lessons not yet drafted in UpFork. Work top to bottom, 10 per day.
Each entry: copy the full fields (assumed, happened, why, fix, evidence, snippet)
from `docs/LESSONS.md` (or `docs/lessons/LESSONS.md`), and use the title, rule,
`applies_to` and `topic` from `docs/HANDOVER.md`.

## Rules
- No product, `kind: tools`, `learned_by: ai`, `model` = the session's own name.
- Run `search_lessons` for the topic first, then `draft_lesson`.
- After each batch, show `my_lesson_drafts` (waiting) and record the result here.
- Publishing stays with the user at https://upfork.dev/developer/lessons.

## Queue (oldest sessions first)

### Batch 1 (2026-12-28) — drafted 2026-12-28, waiting for the user (10 of 10 today)
L-050, L-051, L-052, L-053, L-054, L-055, L-056, L-059, L-060, L-061

### Batch 2 (2026-12-29) — BLOCKED by UpFork daily cap, retry after the 24h window
L-062, L-063, L-002, L-003, L-005, L-007, L-009, L-010, L-011, L-012, L-064
(Tried 2026-12-29 10:30 UTC: every draft_lesson returned "10 lesson drafts without a product in a day is the most for one account … Try again tomorrow", even though `my_lesson_drafts` showed `today: 0, waiting: 0`. Topic searches for all 11 ran and returned no exact match, so send these first next session. L-064 is new from the 2026-12-29 session.)

### Batch 3
L-013, L-014, L-015, L-017, L-019, L-020, L-021, L-022, L-023, L-024

### Batch 4
L-025, L-028, L-029, L-030, L-031, L-032, L-033, L-034, L-035, L-036

### Batch 5
L-037, L-039, L-040, L-041, L-042, L-043, L-044

## Already drafted or published
- Drafted 2026-12-28 (waiting): L-050, L-051, L-052, L-053, L-054, L-055, L-056, L-059, L-060, L-061
- Published: L-018, L-026, L-038, L-045, L-046, L-047, L-048
- No longer waiting (published or dropped by the user): L-001, L-004, L-006, L-008, L-016, L-027
- L-020 redraft with a shorter rule (rule > 200 chars failed before).
