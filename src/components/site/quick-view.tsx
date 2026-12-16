"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Star, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { formatPrice } from "@/lib/format";
import type { Tour } from "@/lib/schemas";

/**
 * Quick view dialog (brief §8.2). Opens over the listing so a traveller can check
 * the key facts and photos without losing their filters or scroll position — the
 * usual reason people bounce back from a detail page.
 */
export function QuickView({
  tour,
  open,
  onClose,
  locale,
}: {
  tour: Tour | null;
  open: boolean;
  onClose: () => void;
  locale: string;
}) {
  const t = useTranslations("tours");
  const td = useTranslations("tourDetail");
  const fa = locale === "fa";
  const panel = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open || !tour) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={t("filters.close")}
        onClick={onClose}
        className="absolute inset-0 bg-[color:color-mix(in_oklch,var(--foreground)_45%,transparent)] backdrop-blur-sm"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={fa ? tour.title.fa : tour.title.en}
        tabIndex={-1}
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-background shadow-xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-4">
          <div>
            <p className="text-overline text-muted-foreground">
              {tour.durationDays} {fa ? "روز" : "days"} · {tour.ratingAvg.toFixed(1)} ★ ({tour.ratingCount})
            </p>
            <p className="mt-1 font-display text-xl leading-tight">
              {fa ? tour.title.fa : tour.title.en}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("filters.close")}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 gap-2">
            {tour.images.slice(0, 3).map((image) => (
              <div key={image} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-control)] bg-muted">
                <KarvanImage id={image} locale={locale} fill sizes="200px" />
              </div>
            ))}
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {fa ? tour.summary.fa : tour.summary.en}
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: fa ? "مدت" : "Duration", value: td("days", { count: tour.durationDays }) },
              { label: fa ? "گروه" : "Group", value: `max ${tour.maxTravelersPerBooking}` },
              { label: fa ? "فعالیت" : "Activity", value: `${tour.activityLevel}/5` },
              { label: fa ? "شروع" : "Starts", value: fa ? tour.startCity.fa : tour.startCity.en },
            ].map((fact) => (
              <div key={fact.label} className="rounded-[var(--radius-control)] border border-border bg-card px-3 py-2">
                <dt className="text-[11px] text-muted-foreground">{fact.label}</dt>
                <dd className="font-sans text-sm">{fact.value}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-4 space-y-1">
            {tour.highlights.slice(0, 4).map((highlight) => (
              <li key={highlight.en} className="flex items-start gap-2 text-sm">
                <Star className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
                {fa ? highlight.fa : highlight.en}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="font-display text-xl tabular">{formatPrice(tour.basePriceCents, { locale })}</p>
          <Link
            href={`/tours/${tour.slug}`}
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
          >
            {fa ? "جزئیات کامل" : "Full details"}
          </Link>
        </div>
      </div>
    </div>
  );
}
