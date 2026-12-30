"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Heart, Scale, Check, ChevronDown, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCurrencyStore } from "@/stores/currency-store";
import { useDemoStore } from "@/stores/demo-store";
import { CURRENCIES, type CurrencyCode } from "@/lib/format";
import { LocaleSwitcher } from "@/components/theme/locale-switcher";
import { DEMO_ACCOUNTS } from "@/lib/auth/demo-accounts";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

const DEMO_CUSTOMER_ID = DEMO_ACCOUNTS.traveler.customerId;

interface TourLite {
  id: string;
  slug: string;
  title: string;
}

/**
 * Header utilities (brief §7.1): currency & language popover, wishlist and
 * compare popovers with real contents. Both read the same service layer as the
 * pages, so the counts and the lists cannot disagree.
 */
export function HeaderUtilities({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("header");
  const tp = useTranslations("header.popover");
  const locale = useLocale();
  const compareIds = useDemoStore((state) => state.compareIds);
  const toggleCompare = useDemoStore((state) => state.toggleCompare);

  const [panel, setPanel] = React.useState<"wishlist" | "compare" | null>(null);
  const [tourList, setTourList] = React.useState<TourLite[] | null>(null);
  const [wishlistIds, setWishlistIds] = React.useState<string[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const container = React.useRef<HTMLDivElement>(null);

  const iconClass = cn(
    "inline-flex size-9 items-center justify-center rounded-full",
    "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
    compact
      ? "text-white hover:bg-white/10"
      : "text-foreground/80 hover:bg-muted hover:text-foreground",
  );

  // Load the catalog when a popover is first opened (D-038): the header shows
  // on every page, and a 100-tour payload on page load competed with the LCP
  // image on mobile for no visible benefit.
  const requestedLocale = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!panel) return;
    if (requestedLocale.current === locale) return;
    requestedLocale.current = locale;
    let cancelled = false;
    void (async () => {
      try {
        const [tourPage, items] = await Promise.all([
          api.tours.list({ pageSize: 100, sort: "recommended" }),
          api.wishlist.items(DEMO_CUSTOMER_ID),
        ]);
        if (cancelled) return;
        setTourList(
          tourPage.items.map((tour) => ({
            id: tour.id,
            slug: tour.slug,
            title: locale === "fa" ? tour.title.fa : tour.title.en,
          })),
        );
        setWishlistIds(items.map((item) => item.tourId));
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [panel, locale]);

  React.useEffect(() => {
    if (!panel) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setPanel(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPanel(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panel]);

  const wishlistCount = wishlistIds?.length ?? 0;
  const tourById = React.useMemo(() => {
    const map = new Map<string, TourLite>();
    for (const tour of tourList ?? []) map.set(tour.id, tour);
    return map;
  }, [tourList]);
  const compareRows = compareIds
    .map((id) => tourById.get(id))
    .filter((tour): tour is TourLite => Boolean(tour));
  const wishlistRows = (wishlistIds ?? [])
    .map((id) => tourById.get(id))
    .filter((tour): tour is TourLite => Boolean(tour))
    .slice(0, 4);

  const countBadge = (count: number) =>
    count > 0 ? (
      <span
        aria-hidden="true"
        className="absolute -top-0.5 -end-0.5 inline-flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground tabular"
      >
        {count}
      </span>
    ) : null;

  return (
    <div ref={container} className="flex items-center gap-0.5">
      <div className="relative">
        <button
          type="button"
          onClick={() => setPanel((value) => (value === "wishlist" ? null : "wishlist"))}
          aria-label={wishlistCount > 0 ? `${t("wishlist")} ${wishlistCount}` : t("wishlist")}
          aria-expanded={panel === "wishlist"}
          aria-haspopup="dialog"
          className={cn(iconClass, "relative")}
        >
          <Heart className="size-4" aria-hidden="true" />
          {countBadge(wishlistCount)}
        </button>
        {panel === "wishlist" ? (
          <div
            role="dialog"
            aria-label={tp("wishlistTitle")}
            className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-border bg-popover p-3 shadow-xl"
          >
            <p className="mb-2 text-overline text-muted-foreground">{tp("wishlistTitle")}</p>
            {wishlistIds === null && !failed ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">{tp("loading")}</p>
            ) : wishlistRows.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">{tp("wishlistEmpty")}</p>
            ) : (
              <ul className="space-y-0.5">
                {wishlistRows.map((tour) => (
                  <li key={tour.id}>
                    <Link
                      href={`/tours/${tour.slug}`}
                      onClick={() => setPanel(null)}
                      className="block truncate rounded-lg px-2 py-1.5 font-sans text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      {tour.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/account/wishlist"
              onClick={() => setPanel(null)}
              className="mt-2 inline-flex font-sans text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {tp("wishlistViewAll")} →
            </Link>
          </div>
        ) : null}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => setPanel((value) => (value === "compare" ? null : "compare"))}
          aria-label={compareIds.length > 0 ? `${t("compare")} ${compareIds.length}` : t("compare")}
          aria-expanded={panel === "compare"}
          aria-haspopup="dialog"
          className={cn(iconClass, "relative")}
        >
          <Scale className="size-4" aria-hidden="true" />
          {countBadge(compareIds.length)}
        </button>
        {panel === "compare" ? (
          <div
            role="dialog"
            aria-label={tp("compareTitle")}
            className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-border bg-popover p-3 shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-overline text-muted-foreground">{tp("compareTitle")}</p>
              {compareIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => compareIds.forEach((id) => toggleCompare(id))}
                  className="font-sans text-[11px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  {tp("compareClear")}
                </button>
              ) : null}
            </div>
            {compareIds.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">{tp("compareEmpty")}</p>
            ) : compareRows.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">{tp("loading")}</p>
            ) : (
              <ul className="space-y-0.5">
                {compareRows.map((tour) => (
                  <li key={tour.id} className="flex items-center gap-1">
                    <Link
                      href={`/tours/${tour.slug}`}
                      onClick={() => setPanel(null)}
                      className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 font-sans text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      {tour.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(tour.id)}
                      aria-label={tp("remove", { name: tour.title })}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/compare"
              onClick={() => setPanel(null)}
              className="mt-2 inline-flex font-sans text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {tp("compareViewAll")} →
            </Link>
          </div>
        ) : null}
      </div>

      <CurrencyLanguagePopover compact={compact} locale={locale} />
    </div>
  );
}

function CurrencyLanguagePopover({
  compact,
  locale,
}: {
  compact: boolean;
  locale: string;
}) {
  const t = useTranslations("header");
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const currency = useCurrencyStore((state) => state.currency);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const container = React.useRef<HTMLDivElement>(null);

  const active = (currency ?? (locale === "fa" ? "IRT" : "USD")) as CurrencyCode;

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const visible = CURRENCIES.filter((entry) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      entry.code.toLowerCase().includes(needle) ||
      entry.label.en.toLowerCase().includes(needle) ||
      entry.label.fa.includes(needle)
    );
  });

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${active} · ${t("currency")} · ${t("language")}`}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 font-sans text-xs font-semibold",
          "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          compact
            ? "border-white/30 text-white hover:bg-white/10"
            : "border-border bg-card text-foreground hover:bg-muted",
        )}
      >
        <span className="tabular">{active}</span>
        <ChevronDown
          className={cn("size-3 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t("currency")}
          className="absolute end-0 top-full z-50 mt-2 w-72 rounded-[var(--radius-card)] border border-border bg-popover p-3 shadow-xl"
        >
          <p className="mb-2 text-overline text-muted-foreground">{t("language")}</p>
          <LocaleSwitcher className="mb-3 inline-flex w-full items-center rounded-full border border-border bg-card p-0.5" />

          <p className="mb-2 text-overline text-muted-foreground">{t("currency")}</p>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("currency")}
            className="mb-2 w-full rounded-[var(--radius-control)] border border-input bg-card px-3 py-1.5 font-sans text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
          <ul className="max-h-56 space-y-0.5 overflow-y-auto">
            {visible.map((entry) => (
              <li key={entry.code}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency(entry.code as CurrencyCode);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start font-sans text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <span className="w-12 font-mono text-xs text-muted-foreground">{entry.code}</span>
                  <span className="flex-1">{locale === "fa" ? entry.label.fa : entry.label.en}</span>
                  {active === entry.code ? (
                    <Check className="size-3.5 text-primary" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            ))}
            {visible.length === 0 ? (
              <li className="px-2 py-1.5 text-sm text-muted-foreground">—</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
