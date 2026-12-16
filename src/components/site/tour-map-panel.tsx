"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Map as MapIcon, Plus, Minus, Crosshair } from "lucide-react";
import { formatPrice } from "@/lib/format";
import type { Destination, Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * Map split view (brief §8.2). A real map library (MapLibre) is Phase 8; what
 * matters now is that the interaction exists and is honest: markers are placed
 * from each tour's destination coordinates, hovering a card highlights its
 * marker and clicking one opens the card. Nothing here pretends to be tiles.
 */
export function TourMapPanel({
  tours,
  destinations,
  activeId,
  onHover,
  onQuickView,
}: {
  tours: Tour[];
  destinations: Destination[];
  activeId: string | null;
  onHover: (id: string | null) => void;
  onQuickView: (tour: Tour) => void;
}) {
  const locale = useLocale();
  const t = useTranslations("tours");
  const fa = locale === "fa";
  const [zoom, setZoom] = React.useState(1);

  const byId = new Map(destinations.map((destination) => [destination.id, destination]));
  // Normalise lon/lat to percentages so the markers land in the right place
  // relative to each other without a projection library.
  const points = tours
    .map((tour) => {
      const destination = byId.get(tour.destinationId);
      if (!destination) return null;
      return {
        tour,
        x: ((destination.lng + 180) / 360) * 100,
        y: ((90 - destination.lat) / 180) * 100,
      };
    })
    .filter((point): point is { tour: Tour; x: number; y: number } => Boolean(point));

  return (
    <div className="sticky top-24 h-[calc(100vh-8rem)] overflow-hidden rounded-[var(--radius-card)] border border-border bg-muted">
      <div className="topo absolute inset-0" aria-hidden="true" />
      <div
        className="absolute inset-0 origin-center transition-transform duration-300"
        style={{ transform: `scale(${zoom})` }}
      >
        {points.map((point) => {
          const active = point.tour.id === activeId;
          return (
            <button
              key={point.tour.id}
              type="button"
              onMouseEnter={() => onHover(point.tour.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(point.tour.id)}
              onClick={() => onQuickView(point.tour)}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-1 font-sans text-[11px] font-semibold shadow-sm transition-[transform,background-color]",
                active
                  ? "z-10 scale-110 border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary",
              )}
              aria-label={`${fa ? point.tour.title.fa : point.tour.title.en} — ${formatPrice(point.tour.basePriceCents, { locale })}`}
            >
              {formatPrice(point.tour.basePriceCents, { locale })}
            </button>
          );
        })}
      </div>

      <div className="absolute bottom-3 end-3 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setZoom((value) => Math.min(2, value + 0.2))}
          aria-label={fa ? "بزرگ‌نمایی" : "Zoom in"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((value) => Math.max(0.6, value - 0.2))}
          aria-label={fa ? "کوچک‌نمایی" : "Zoom out"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label={fa ? "بازنشانی" : "Reset"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Crosshair className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">
        <MapIcon className="size-3" aria-hidden="true" />
        {fa ? "نقشهٔ تعاملی — MapLibre در فاز ۸" : "Interactive map — MapLibre in Phase 8"}
      </div>

      <p className="sr-only">{t("results", { count: tours.length })}</p>
    </div>
  );
}
