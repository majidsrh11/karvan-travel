"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { formatPrice } from "@/lib/format";
import {
  useRecentlyViewedStore,
  type RecentlyViewedEntry,
} from "@/stores/recently-viewed-store";

/**
 * Records the current tour page in the recently-viewed store (brief §12 row 18).
 * Rendered on the tour detail page; writes once per slug.
 */
export function RecordTourView({ entry }: { entry: Omit<RecentlyViewedEntry, "viewedAt"> }) {
  const add = useRecentlyViewedStore((state) => state.add);
  const done = React.useRef(false);
  React.useEffect(() => {
    if (done.current) return;
    done.current = true;
    add(entry);
  }, [add, entry]);
  return null;
}

/**
 * Recently-viewed rail for key pages (home, tours listing, tour detail). It
 * hides itself when the visitor has no history, and waits for the persisted
 * store so server and client markup match.
 */
const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function RecentlyViewedRail({ locale }: { locale: string }) {
  const t = useTranslations("homeSections.recent");
  const fa = locale === "fa";
  const items = useRecentlyViewedStore((state) => state.items);
  const clear = useRecentlyViewedStore((state) => state.clear);
  // Server renders nothing; the client shows the rail after hydration, so the
  // persisted localStorage history never causes a markup mismatch.
  const mounted = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  if (!mounted || items.length === 0) return null;

  return (
    <section
      aria-labelledby="recently-viewed-heading"
      className="mx-auto w-full max-w-[1320px] px-4 py-12 sm:px-6"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-overline text-primary">{t("overline")}</p>
          <h2 id="recently-viewed-heading" className="mt-2 font-display text-display-lg">
            {t("title")}
          </h2>
        </div>
        <button
          type="button"
          onClick={clear}
          className="rounded-full border border-border px-3 py-1 font-sans text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground"
        >
          {t("clear")}
        </button>
      </div>

      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:thin]">
        {items.map((item) => {
          const title = fa ? item.title.fa : item.title.en;
          return (
            <li
              key={item.id}
              className="group relative w-[240px] shrink-0 snap-start overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm"
            >
              <Link href={item.href} className="block">
                <span className="sr-only">{title}</span>
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {item.image ? (
                    <KarvanImage
                      id={item.image}
                      locale={locale}
                      fill
                      sizes="240px"
                      className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                    />
                  ) : null}
                  {item.discountPercent && item.discountPercent > 0 ? (
                    <span className="absolute start-2 top-2 rounded-full bg-highlight px-2 py-0.5 font-sans text-[11px] font-semibold text-highlight-foreground">
                      −{item.discountPercent}%
                    </span>
                  ) : null}
                </div>
              </Link>
              <div className="flex flex-col gap-1.5 p-4">
                {item.durationDays && item.ratingAvg !== undefined ? (
                  <p className="flex items-center gap-1 text-overline text-muted-foreground">
                    {item.durationDays} {fa ? "روز" : "days"}
                    <Star className="size-3 fill-accent text-accent" aria-hidden="true" />
                    {item.ratingAvg.toFixed(1)}
                    {item.ratingCount ? ` (${item.ratingCount})` : ""}
                  </p>
                ) : null}
                <h3 className="font-display text-base leading-tight">
                  <Link href={item.href} className="hover:underline">
                    {title}
                  </Link>
                </h3>
                {item.basePriceCents !== undefined ? (
                  <p className="font-display text-base tabular">
                    {formatPrice(item.basePriceCents, { locale })}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
