"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Search, Calendar, Users, MapPin, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SearchConsoleDestination {
  id: string;
  label: string;
  country: string;
}

const STYLES = ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"] as const;
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FA = ["فرو", "ارد", "خرد", "تیر", "مرد", "شهر", "مهر", "آبا", "آذر", "دی", "بهم", "اسف"];

/**
 * Hero trip search console (brief §7.2). Four fields where the reference had one
 * — where, when, who and an expandable style/budget row — and it writes a real
 * query string, so the result is the normal listing rather than a second search
 * implementation that can drift.
 */
export function SearchConsole({ destinations }: { destinations: SearchConsoleDestination[] }) {
  const t = useTranslations("searchConsole");
  const locale = useLocale();
  const router = useRouter();
  const fa = locale === "fa";

  const [tripType, setTripType] = React.useState<"tours" | "experiences" | "custom">("tours");
  const [destinationId, setDestinationId] = React.useState("");
  const [month, setMonth] = React.useState<number | null>(null);
  const [date, setDate] = React.useState("");
  const [adults, setAdults] = React.useState(2);
  const [children, setChildren] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [style, setStyle] = React.useState<string | null>(null);
  const [budget, setBudget] = React.useState(0);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (tripType === "custom") {
      router.push("/plan-a-trip");
      return;
    }
    const params = new URLSearchParams();
    if (destinationId) params.set("destinationId", destinationId);
    if (style) params.set("style", style);
    if (budget > 0) params.set("maxPrice", String(budget));
    if (month !== null) params.set("month", String(month));
    params.set("travelers", String(adults + children));
    const query = params.toString();
    router.push(query ? `/tours?${query}` : "/tours");
  }

  const months = fa ? MONTHS_FA : MONTHS_EN;

  return (
    <form
      onSubmit={submit}
      aria-label={t("label")}
      className="glass w-full rounded-[var(--radius-media)] p-3 text-foreground shadow-xl sm:p-4"
    >
      <div role="tablist" aria-label={t("label")} className="mb-3 flex gap-1">
        {(["tours", "experiences", "custom"] as const).map((type) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={tripType === type}
            onClick={() => setTripType(type)}
            className={cn(
              "rounded-full px-3 py-1.5 font-sans text-sm font-medium",
              tripType === type
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {t(`tabs.${type}`)}
          </button>
        ))}
      </div>

      <div className="grid gap-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
        <div className="flex flex-col gap-1 rounded-[var(--radius-control)] bg-card px-3 py-2">
          <label htmlFor="sc-where" className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <MapPin className="size-3" aria-hidden="true" />
            {t("where.label")}
          </label>
          <select
            id="sc-where"
            value={destinationId}
            onChange={(event) => setDestinationId(event.target.value)}
            className="w-full bg-transparent font-sans text-sm font-medium text-foreground focus-visible:outline-none"
          >
            <option value="">{t("where.anywhere")}</option>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destination.label} · {destination.country}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 rounded-[var(--radius-control)] bg-card px-3 py-2">
          <label htmlFor="sc-when" className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Calendar className="size-3" aria-hidden="true" />
            {t("when.label")}
          </label>
          <input
            id="sc-when"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setMonth(null);
            }}
            className="w-full bg-transparent font-sans text-sm font-medium text-foreground focus-visible:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1 rounded-[var(--radius-control)] bg-card px-3 py-2">
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Users className="size-3" aria-hidden="true" />
            {t("who.label")}
          </span>
          <div className="flex items-center justify-between gap-2">
            <Stepper label={t("who.adults")} value={adults} min={1} max={8} onChange={setAdults} />
            <Stepper label={t("who.children")} value={children} min={0} max={6} onChange={setChildren} />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-6 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <Search className="size-4" aria-hidden="true" />
          {t("submit")}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-muted-foreground">{t("when.flexible")}</span>
        {months.map((label, index) => {
          const active = month === index + 1;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setMonth(active ? null : index + 1);
                setDate("");
              }}
              className={cn(
                "rounded-full border px-2.5 py-0.5 font-sans text-xs",
                active
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border text-muted-foreground hover:border-foreground/30",
              )}
            >
              {label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="ms-auto inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 font-sans text-xs text-muted-foreground hover:border-foreground/30"
        >
          <SlidersHorizontal className="size-3" aria-hidden="true" />
          {t("more")}
        </button>
      </div>

      {expanded ? (
        <div className="mt-3 grid gap-3 rounded-[var(--radius-control)] border border-border bg-card p-3 sm:grid-cols-2">
          <div>
            <p className="text-overline text-muted-foreground">{t("style.label")}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {STYLES.map((value) => {
                const active = style === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStyle(active ? null : value)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 font-sans text-xs",
                      active
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border text-muted-foreground hover:border-foreground/30",
                    )}
                  >
                    {t(`style.${value}` as never)}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="sc-budget" className="text-overline text-muted-foreground">
              {t("budget.label")}
            </label>
            <input
              id="sc-budget"
              type="range"
              min={0}
              max={600000}
              step={25000}
              value={budget}
              onChange={(event) => setBudget(Number(event.target.value))}
              className="mt-3 w-full accent-[var(--primary)]"
            />
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              {budget === 0
                ? t("budget.any")
                : t("budget.upTo", { value: Math.round(budget / 100).toLocaleString(fa ? "fa-IR" : "en-US") })}
            </p>
          </div>
        </div>
      ) : null}
    </form>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="inline-flex size-6 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-35"
        aria-label={`${label} −`}
      >
        −
      </button>
      <span className="w-4 text-center font-sans text-sm tabular">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="inline-flex size-6 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-35"
        aria-label={`${label} +`}
      >
        +
      </button>
    </span>
  );
}
