"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export interface FilterState {
  destinationId?: string;
  style?: string;
  groupType?: string;
  signature?: boolean;
  maxPrice?: number;
  minDays?: number;
  maxDays?: number;
  sort?: string;
}

const STYLES = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
] as const;

const GROUPS = ["small-group", "private", "family"] as const;

const DURATIONS = [
  { key: "weekend", minDays: 1, maxDays: 3 },
  { key: "short", minDays: 4, maxDays: 6 },
  { key: "week", minDays: 7, maxDays: 9 },
  { key: "long", minDays: 10, maxDays: 999 },
] as const;

const SORTS = ["recommended", "price-asc", "price-desc", "rating", "duration"] as const;

/**
 * Filter panel for /tours (brief §8.2). State lives in the URL so a filtered
 * view is shareable and the back button works; this component only writes to
 * the query string and lets the server page do the filtering.
 */
export function TourFilters({
  initial,
  total,
  className,
}: {
  initial: FilterState;
  total: number;
  className?: string;
}) {
  const t = useTranslations("tours");
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  function apply(patch: Partial<FilterState>) {
    const next = { ...initial, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === false || value === "") continue;
      params.set(key, String(value));
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function clear() {
    router.push(pathname);
  }

  const activeCount = [
    initial.style,
    initial.groupType,
    initial.signature ? "1" : undefined,
    initial.maxPrice,
    initial.minDays,
    initial.maxDays,
  ].filter(Boolean).length;

  const body = (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="text-overline text-muted-foreground">{t("filters.style")}</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STYLES.map((style) => {
            const active = initial.style === style;
            return (
              <button
                key={style}
                type="button"
                aria-pressed={active}
                onClick={() => apply({ style: active ? undefined : style })}
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                )}
              >
                {t(`styles.${style}` as never)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-overline text-muted-foreground">{t("filters.duration")}</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DURATIONS.map((duration) => {
            const active =
              initial.minDays === duration.minDays && initial.maxDays === duration.maxDays;
            return (
              <button
                key={duration.key}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  apply(
                    active
                      ? { minDays: undefined, maxDays: undefined }
                      : { minDays: duration.minDays, maxDays: duration.maxDays },
                  )
                }
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {t(`duration.${duration.key}` as never)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-overline text-muted-foreground">{t("filters.group")}</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {GROUPS.map((group) => {
            const active = initial.groupType === group;
            return (
              <button
                key={group}
                type="button"
                aria-pressed={active}
                onClick={() => apply({ groupType: active ? undefined : group })}
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {t(`group.${group}` as never)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-overline text-muted-foreground">{t("filters.price")}</legend>
        <label className="mt-2 block font-sans text-sm">
          <span className="text-muted-foreground">{t("filters.upTo")} </span>
          <output className="font-semibold tabular">
            {initial.maxPrice ? `$${Math.round(initial.maxPrice / 100).toLocaleString("en-US")}` : t("filters.any")}
          </output>
        </label>
        <input
          type="range"
          min={50000}
          max={600000}
          step={25000}
          value={initial.maxPrice ?? 600000}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (value >= 600000) apply({ maxPrice: undefined });
            else apply({ maxPrice: value });
          }}
          className="mt-2 w-full accent-[var(--primary)]"
          aria-label={t("filters.price")}
        />
      </fieldset>

      <label className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm">
        <span>{t("filters.signatureOnly")}</span>
        <input
          type="checkbox"
          checked={Boolean(initial.signature)}
          onChange={(event) => apply({ signature: event.target.checked || undefined })}
          className="size-4 accent-[var(--primary)]"
        />
      </label>

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={clear}
          className="rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm font-semibold hover:bg-muted"
        >
          {t("filters.clear")}
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Mobile: a sheet with a live count (brief §8.2) */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold"
          aria-expanded={open}
        >
          {t("filters.open")}
          {activeCount > 0 ? (
            <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {activeCount}
            </span>
          ) : null}
        </button>

        {open ? (
          <div className="fixed inset-0 z-50 flex items-end">
            <button
              type="button"
              aria-label={t("filters.close")}
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-[color:color-mix(in_oklch,var(--foreground)_45%,transparent)]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t("filters.open")}
              className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] border-t border-border bg-background p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-display text-lg">{t("filters.title")}</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="font-sans text-sm font-semibold text-primary"
                >
                  {t("filters.close")}
                </button>
              </div>
              {body}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-5 w-full rounded-[var(--radius-control)] bg-primary px-4 py-3 font-sans text-sm font-semibold text-primary-foreground"
              >
                {t("filters.show", { count: total })}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Desktop: sticky sidebar */}
      <div className={cn("hidden lg:block", className)}>
        <div className="sticky top-24 rounded-[var(--radius-card)] border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-display text-lg">{t("filters.title")}</p>
            <span className="text-xs text-muted-foreground tabular">{total}</span>
          </div>
          {body}
        </div>
      </div>
    </>
  );
}

/** Sort select + grid/list toggle (brief §12 row 22), URL-synced. */
export function TourToolbar({
  initial,
  total,
}: {
  initial: FilterState;
  total: number;
}) {
  const t = useTranslations("tours");
  const router = useRouter();
  const pathname = usePathname();

  function setSort(sort: string) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...initial, sort })) {
      if (value === undefined || value === false || value === "") continue;
      params.set(key, String(value));
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <p className="font-sans text-sm text-muted-foreground">
        {t("results", { count: total })}
      </p>
      <label className="inline-flex items-center gap-2 font-sans text-sm">
        <span className="text-muted-foreground">{t("sort.label")}</span>
        <select
          value={initial.sort ?? "recommended"}
          onChange={(event) => setSort(event.target.value)}
          className="rounded-[var(--radius-control)] border border-border bg-card px-3 py-1.5 font-sans text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {t(`sort.${sort}` as never)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
