"use client";

import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";
import type { Tour } from "@/lib/schemas";
import { Heart, Star } from "lucide-react";
import { useDemoStore } from "@/stores/demo-store";
import { cn } from "@/lib/cn";

export type TourCardVariant = "grid" | "list" | "compact";

/**
 * Tour Card v2 (brief §12 row 10). One component, three variants, so a rail, a
 * grid and a search result all stay visually consistent. The save button and
 * compare tray are real client actions backed by the demo store.
 */
export function TourCard({
  tour,
  locale,
  variant = "grid",
  priority = false,
}: {
  tour: Tour;
  locale: string;
  variant?: TourCardVariant;
  priority?: boolean;
}) {
  const compareIds = useDemoStore((state) => state.compareIds);
  const toggleCompare = useDemoStore((state) => state.toggleCompare);
  const comparing = compareIds.includes(tour.id);

  const title = locale === "fa" ? tour.title.fa : tour.title.en;
  const summary = locale === "fa" ? tour.summary.fa : tour.summary.en;
  const price = formatPrice(tour.basePriceCents, { locale });
  const discounted = tour.discountPercent > 0;

  const image = (
    <div
      className={cn(
        "relative overflow-hidden bg-muted",
        variant === "list" ? "aspect-[4/3] w-full sm:w-64 sm:shrink-0" : "aspect-[4/3]",
      )}
    >
      <KarvanImage
        id={tour.images[0]}
        locale={locale}
        fill
        priority={priority}
        sizes={variant === "list" ? "(max-width: 640px) 100vw, 256px" : "(max-width: 640px) 100vw, 33vw"}
        className="transition-transform duration-[var(--duration-4)] group-hover:scale-[1.04]"
      />
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {tour.signature ? <Badge variant="accent">Signature</Badge> : null}
          {discounted ? <Badge variant="highlight">−{tour.discountPercent}%</Badge> : null}
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            toggleCompare(tour.id);
          }}
          aria-pressed={comparing}
          aria-label={comparing ? "Remove from compare" : "Add to compare"}
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-full backdrop-blur",
            comparing ? "bg-accent text-accent-foreground" : "bg-white/85 text-foreground hover:bg-white",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          )}
        >
          <Heart className={cn("size-4", comparing && "fill-current")} aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  const body = (
    <div className="flex flex-1 flex-col gap-2 p-5">
      <p className="flex items-center gap-2 text-overline text-muted-foreground">
        <span>{tour.durationDays} {locale === "fa" ? "روز" : "days"}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-0.5">
          <Star className="size-3 fill-accent text-accent" aria-hidden="true" />
          {tour.ratingAvg.toFixed(1)}
          <span className="text-muted-foreground/70">({tour.ratingCount})</span>
        </span>
      </p>

      <h3 className="font-display text-xl leading-tight">
        <Link href={`/tours/${tour.slug}`} className="hover:underline">
          {title}
        </Link>
      </h3>

      {variant !== "compact" ? (
        <p className="line-clamp-2 text-sm text-muted-foreground">{summary}</p>
      ) : null}

      <div className="mt-auto flex items-end justify-between gap-3 pt-2">
        <p className="font-display text-lg tabular">
          {price}
          {discounted ? (
            <span className="ms-2 text-xs font-normal text-muted-foreground line-through">
              {formatPrice(Math.round(tour.basePriceCents / (1 - tour.discountPercent / 100)), { locale })}
            </span>
          ) : null}
        </p>
        <Link
          href={`/tours/${tour.slug}`}
          className="font-sans text-sm font-semibold text-primary hover:underline"
        >
          {locale === "fa" ? "جزئیات →" : "Details →"}
        </Link>
      </div>
    </div>
  );

  return (
    <article
      className={cn(
        "group relative flex overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm",
        "transition-[transform,box-shadow] duration-[var(--duration-2)] ease-[var(--ease-karvan)] hover:-translate-y-1 hover:shadow-lg",
        variant === "list" ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      {image}
      {body}
    </article>
  );
}
