"use client";

import * as React from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { formatPrice } from "@/lib/format";
import type { Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";

type RailTour = Pick<
  Tour,
  "id" | "slug" | "title" | "summary" | "images" | "durationDays" | "ratingAvg" | "ratingCount" | "basePriceCents" | "discountPercent" | "signature" | "style"
>;

const TABS = ["trending", "bestsellers", "new", "lastMinute"] as const;

/**
 * Trending tours rail (brief §8.1 section 5 / §12 row 9). Tabs re-sort the same
 * seeded set client-side — no extra request, no duplicated card component. The
 * rail scrolls horizontally with real buttons for keyboard and touch users,
 * rather than relying on a hidden scrollbar.
 */
export function TourRail({
  tours,
  locale,
  labels,
}: {
  tours: RailTour[];
  locale: string;
  labels: { title: string; overline: string; viewAll: string; tabs: Record<string, string> };
}) {
  const fa = locale === "fa";
  const [tab, setTab] = React.useState<(typeof TABS)[number]>("trending");
  const railRef = React.useRef<HTMLDivElement>(null);

  const ordered = React.useMemo(() => {
    const copy = [...tours];
    if (tab === "bestsellers") return copy.sort((a, b) => b.ratingCount - a.ratingCount);
    if (tab === "new") return copy.sort((a, b) => Number(b.signature) - Number(a.signature));
    if (tab === "lastMinute") return copy.sort((a, b) => b.discountPercent - a.discountPercent);
    return copy.sort((a, b) => b.ratingAvg - a.ratingAvg);
  }, [tours, tab]);

  function scrollBy(direction: 1 | -1) {
    const rail = railRef.current;
    if (!rail) return;
    const amount = Math.round(rail.clientWidth * 0.8);
    rail.scrollBy({ left: direction * amount, behavior: "smooth" });
  }

  return (
    <section aria-labelledby="rail-heading" className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-overline text-primary">{labels.overline}</p>
          <h2 id="rail-heading" className="mt-2 font-display text-display-lg">
            {labels.title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label={labels.title} className="flex gap-1">
            {TABS.map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  tab === value
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {labels.tabs[value]}
              </button>
            ))}
          </div>
          <div className="hidden gap-1 sm:flex">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label={fa ? "قبلی" : "Previous"}
              className="inline-flex size-8 items-center justify-center rounded-full border border-border hover:bg-muted rtl:rotate-180"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label={fa ? "بعدی" : "Next"}
              className="inline-flex size-8 items-center justify-center rounded-full border border-border hover:bg-muted rtl:rotate-180"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={railRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:thin]"
      >
        {ordered.map((tour) => (
          <article
            key={tour.id}
            className="group relative w-[280px] shrink-0 snap-start overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-lg"
          >
            <Link href={`/tours/${tour.slug}`} className="block">
              <span className="sr-only">{fa ? tour.title.fa : tour.title.en}</span>
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <KarvanImage
                  id={tour.images[0]}
                  locale={locale}
                  fill
                  sizes="280px"
                  className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                />
                {tour.discountPercent > 0 ? (
                  <span className="absolute start-2 top-2 rounded-full bg-highlight px-2 py-0.5 font-sans text-[11px] font-semibold text-highlight-foreground">
                    −{tour.discountPercent}%
                  </span>
                ) : null}
              </div>
            </Link>
            <div className="flex flex-col gap-1.5 p-4">
              <p className="flex items-center gap-1 text-overline text-muted-foreground">
                {tour.durationDays} {fa ? "روز" : "days"}
                <Star className="size-3 fill-accent text-accent" aria-hidden="true" />
                {tour.ratingAvg.toFixed(1)} ({tour.ratingCount})
              </p>
              <h3 className="font-display text-base leading-tight">
                <Link href={`/tours/${tour.slug}`} className="hover:underline">
                  {fa ? tour.title.fa : tour.title.en}
                </Link>
              </h3>
              <p className="font-display text-base tabular">{formatPrice(tour.basePriceCents, { locale })}</p>
            </div>
          </article>
        ))}
      </div>

      <Link href="/tours" className="mt-4 inline-flex font-sans text-sm font-semibold text-primary hover:underline">
        {labels.viewAll} →
      </Link>
    </section>
  );
}
