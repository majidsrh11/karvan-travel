"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { LayoutGrid, List, Map as MapIcon, Eye } from "lucide-react";
import { TourCard } from "@/components/site/tour-card";
import { QuickView } from "@/components/site/quick-view";
import { TourMapPanel } from "@/components/site/tour-map-panel";
import { EmptyState } from "@/components/site/page-hero";
import { Link } from "@/i18n/navigation";
import type { Destination, Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";

type ViewMode = "grid" | "list" | "map";

/**
 * Results area for /tours (brief §8.2): grid, list and map-split views, quick
 * view, and "load more" that appends in batches so the first screen is not
 * blocked by 48 cards. The initial batch is server-rendered; more are fetched
 * through the same service layer, so filters and paging cannot disagree.
 */
export function TourResults({
  initialTours,
  allTours,
  destinations,
  locale,
}: {
  initialTours: Tour[];
  allTours: Tour[];
  destinations: Destination[];
  locale: string;
}) {
  const t = useTranslations("tours");
  const fa = locale === "fa";
  const [view, setView] = React.useState<ViewMode>("grid");
  const [visibleCount, setVisibleCount] = React.useState(Math.min(9, allTours.length));
  const [quickViewTour, setQuickViewTour] = React.useState<Tour | null>(null);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const sentinel = React.useRef<HTMLDivElement>(null);

  const visible = allTours.slice(0, visibleCount);
  const hasMore = visibleCount < allTours.length;

  // Infinite scroll with a "Load more" button as the accessible fallback: the
  // observer is an enhancement, the button always works.
  React.useEffect(() => {
    if (!hasMore) return;
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => Math.min(count + 9, allTours.length));
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, allTours.length]);

  if (allTours.length === 0) {
    return (
      <EmptyState
        title={t("empty.title")}
        body={t("empty.body")}
        action={
          <Link
            href="/tours"
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground"
          >
            {t("empty.action")}
          </Link>
        }
      />
    );
  }

  const viewButtons: { mode: ViewMode; label: string; Icon: typeof LayoutGrid }[] = [
    { mode: "grid", label: fa ? "شبکه" : "Grid", Icon: LayoutGrid },
    { mode: "list", label: fa ? "لیست" : "List", Icon: List },
    { mode: "map", label: fa ? "نقشه" : "Map", Icon: MapIcon },
  ];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-sans text-xs text-muted-foreground">
          {fa ? "نمایش" : "Showing"} {visible.length} / {allTours.length}
        </p>
        <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-card p-0.5">
          {viewButtons.map(({ mode, label, Icon }) => (
            <button
              key={mode}
              type="button"
              aria-pressed={view === mode}
              onClick={() => setView(mode)}
              className={cn(
                "inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 font-sans text-xs",
                view === mode ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn(view === "map" && "grid gap-4 lg:grid-cols-2")}>
        <div
          className={cn(
            view === "grid" && "grid gap-6 sm:grid-cols-2 xl:grid-cols-3",
            view === "list" && "flex flex-col gap-4",
            view === "map" && "flex max-h-[calc(100vh-8rem)] flex-col gap-3 overflow-y-auto pe-1",
          )}
        >
          {visible.map((tour, index) => (
            <div
              key={tour.id}
              onMouseEnter={() => setHoveredId(tour.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="relative"
            >
              <TourCard
                tour={tour}
                locale={locale}
                variant={view === "list" ? "list" : view === "map" ? "compact" : "grid"}
                priority={index < 3}
              />
              <button
                type="button"
                onClick={() => setQuickViewTour(tour)}
                className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 font-sans text-[11px] font-semibold text-foreground opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] group-hover:opacity-100 [article:hover_&]:opacity-100"
                aria-label={`${fa ? "نمای سریع" : "Quick view"}: ${fa ? tour.title.fa : tour.title.en}`}
              >
                <Eye className="size-3" aria-hidden="true" />
                {fa ? "نمای سریع" : "Quick view"}
              </button>
            </div>
          ))}
        </div>

        {view === "map" ? (
          <div className="hidden lg:block">
            <TourMapPanel
              tours={visible}
              destinations={destinations}
              activeId={hoveredId}
              onHover={setHoveredId}
              onQuickView={setQuickViewTour}
            />
          </div>
        ) : null}
      </div>

      <div ref={sentinel} className="h-4" aria-hidden="true" />

      {hasMore ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => Math.min(count + 9, allTours.length))}
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted"
          >
            {fa ? "بیشتر نشان بده" : "Load more"}
          </button>
        </div>
      ) : null}

      <QuickView
        tour={quickViewTour}
        open={Boolean(quickViewTour)}
        onClose={() => setQuickViewTour(null)}
        locale={locale}
      />

      <p className="sr-only">
        {t("results", { count: initialTours.length })}
      </p>
    </>
  );
}
