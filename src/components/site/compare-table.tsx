"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useDemoStore } from "@/stores/demo-store";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

interface ComparableTour {
  id: string;
  slug: string;
  title: { en: string; fa: string };
  durationDays: number;
  basePriceCents: number;
  discountPercent: number;
  ratingAvg: number;
  ratingCount: number;
  groupType: string;
  maxTravelersPerBooking: number;
  activityLevel: number;
  signature: boolean;
  inclusions: string[];
}

/**
 * Compare table (brief §8.8). Reads the tray from the demo store, so adding a
 * tour on the listing instantly shows up here. Up to three columns; rows are the
 * attributes a traveller actually weighs when choosing.
 */
export function CompareTable({ tours }: { tours: ComparableTour[] }) {
  const t = useTranslations("compare");
  const locale = useLocale();
  const fa = locale === "fa";
  const compareIds = useDemoStore((state) => state.compareIds);
  const toggleCompare = useDemoStore((state) => state.toggleCompare);
  const clearCompare = useDemoStore((state) => state.clearCompare);

  const selected = compareIds
    .map((id) => tours.find((tour) => tour.id === id))
    .filter((tour): tour is ComparableTour => Boolean(tour));

  if (selected.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-16 text-center">
        <p className="font-display text-xl">{t("empty")}</p>
        <Link
          href="/tours"
          className="mt-4 inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground"
        >
          {fa ? "دیدن تورها" : "Browse tours"}
        </Link>
      </div>
    );
  }

  const rows: { key: string; label: string; render: (tour: ComparableTour) => React.ReactNode }[] = [
    {
      key: "price",
      label: fa ? "قیمت" : "Price",
      render: (tour) => (
        <span className="font-display text-lg tabular">
          {formatPrice(
            tour.discountPercent > 0
              ? Math.round(tour.basePriceCents * (1 - tour.discountPercent / 100))
              : tour.basePriceCents,
            { locale },
          )}
        </span>
      ),
    },
    {
      key: "duration",
      label: fa ? "مدت" : "Duration",
      render: (tour) => `${tour.durationDays} ${fa ? "روز" : "days"}`,
    },
    {
      key: "rating",
      label: fa ? "امتیاز" : "Rating",
      render: (tour) => `${tour.ratingAvg.toFixed(1)} (${tour.ratingCount})`,
    },
    {
      key: "group",
      label: fa ? "گروه" : "Group",
      render: (tour) => `${tour.groupType} · max ${tour.maxTravelersPerBooking}`,
    },
    {
      key: "activity",
      label: fa ? "سطح فعالیت" : "Activity",
      render: (tour) => `${tour.activityLevel}/5`,
    },
    {
      key: "signature",
      label: fa ? "ویژه" : "Signature",
      render: (tour) => (tour.signature ? "✓" : "—"),
    },
    {
      key: "inclusions",
      label: fa ? "شامل" : "Inclusions",
      render: (tour) => (
        <ul className="space-y-1 text-start">
          {tour.inclusions.slice(0, 4).map((item) => (
            <li key={item}>✓ {item}</li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={clearCompare}
          className="font-sans text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          {t("clear")}
        </button>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card">
        <table className="w-full min-w-[640px] border-collapse font-sans text-sm">
          <caption className="sr-only">{t("title")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 border-e border-border px-4 py-3 text-start" />
              {selected.map((tour) => (
                <th key={tour.id} scope="col" className="px-4 py-3 text-start align-top">
                  <Link href={`/tours/${tour.slug}`} className="font-display text-base hover:underline">
                    {fa ? tour.title.fa : tour.title.en}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleCompare(tour.id)}
                    className="mt-1 block text-xs text-muted-foreground hover:text-destructive"
                  >
                    {t("remove")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.key} className={cn("border-t border-border", index % 2 === 1 && "bg-muted/30")}>
                <th scope="row" className="border-e border-border px-4 py-2.5 text-start font-medium text-muted-foreground">
                  {row.label}
                </th>
                {selected.map((tour) => (
                  <td key={tour.id} className="px-4 py-2.5 align-top">
                    {row.render(tour)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
