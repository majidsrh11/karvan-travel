# Karvan — Stack

Versions verified with `npm view <pkg> version` on 2026-12-14, then pinned.
Never use canary/beta. Update this file when a version changes.

## Core

| Package | Version | Notes |
|---|---|---|
| next | 16.5.1 | App Router, Turbopack, typed routes, Cache Components |
| react / react-dom | 19.3.1 | React Compiler on |
| typescript | 5.9.x | `strict: true` (npm `latest` showed 7.0.2; stay on 5.x until the ecosystem catches up — see DECISIONS) |
| tailwindcss | 4.3.5 | CSS-first `@theme` |
| @tailwindcss/turbopack | 4.3.x | installed via the Next scaffold |
| pnpm | 12.29.0 | package manager |

## Application libraries (latest stable at time of writing)

| Package | Version |
|---|---|
| next-intl | 4.17.3 |
| zod | 4.6.7 |
| react-hook-form | 7.93.0 |
| @hookform/resolvers | 7.0.16 |
| @tanstack/react-query | 5.108.7 |
| @tanstack/react-table | 9.3.1 |
| nuqs | 2.10.3 |
| zustand | 5.1.0 |
| date-fns | 4.4.0 |
| react-day-picker | 10.0.3 |
| recharts | 3.11.3 |
| cmdk | 1.1.1 |
| sonner | 2.0.8 |
| vaul | 1.1.2 |
| embla-carousel-react | 8.6.0 |
| cobe | 2.2.0 |
| maplibre-gl | 6.22.0 |
| react-map-gl | 8.1.3 |
| @tiptap/react | 3.35.2 |
| @react-pdf/renderer | 4.9.2 |
| qrcode.react | 4.2.0 |
| @dicebear/core | 11.2.0 |
| canvas-confetti | 1.9.4 |
| sharp | 0.35.6 |
| @faker-js/faker | 10.6.0 |
| class-variance-authority | 0.7.1 |
| lenis | 1.3.30 |
| @dnd-kit/core | 6.3.1 |
| react-dropzone | 20.2.3 |
| yet-another-react-lightbox | 3.33.2 |
| react-phone-number-input | 3.4.18 |
| flag-icons | 7.8.0 |
| motion | 15.0.2 |
| lucide-react | 1.91.0 |

## Quality

| Package | Version |
|---|---|
| vitest | 3.2.x (project) — npm latest is 5.1.2, upgrade tracked in DECISIONS |
| playwright | 1.66.0 |
| @testing-library/react | 16.3.x |

## Not installed yet, decided in Phase 1
- shadcn/ui with **Base UI** primitives (installed through the CLI, then restyled)
- `next-themes` for the no-flash dark-mode toggle
- `@axe-core/playwright` for `qa:a11y`
