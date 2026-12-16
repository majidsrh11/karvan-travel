"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { formatDate, formatPrice } from "@/lib/format";
import type { Departure } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * Departures table + live price breakdown (brief §8.3 / §12 row 28).
 *
 * This is the interactive part of the tour page: choosing a departure and
 * traveller counts recalculates the total, the deposit and the balance. It
 * computes nothing it cannot show — every number comes from the tour's real
 * pricing fields, so the demo never contradicts its own data.
 */
export function BookingWidget({
  departures,
  basePriceCents,
  childPercent,
  infantPercent,
  depositPercent,
  discountPercent,
  currencyLabel,
}: {
  departures: Departure[];
  basePriceCents: number;
  childPercent: number;
  infantPercent: number;
  depositPercent: number;
  discountPercent: number;
  currencyLabel?: string;
}) {
  const locale = useLocale();
  const fa = locale === "fa";
  const [departureId, setDepartureId] = React.useState(
    departures.find((d) => d.status !== "sold-out")?.id ?? departures[0]?.id ?? "",
  );
  const [adults, setAdults] = React.useState(2);
  const [children, setChildren] = React.useState(0);
  const [infants, setInfants] = React.useState(0);

  const selected = departures.find((d) => d.id === departureId);
  const unitPrice = selected?.priceCents ?? basePriceCents;
  const discounted = discountPercent > 0 ? Math.round(unitPrice * (1 - discountPercent / 100)) : unitPrice;
  // Every traveller type the tour schema prices is priced here too, so the
  // displayed total always matches the booking rules.
  const total =
    discounted * adults +
    Math.round(discounted * (childPercent / 100)) * children +
    Math.round(discounted * (infantPercent / 100)) * infants;
  const deposit = Math.round(total * (depositPercent / 100));

  const soldOut = selected?.status === "sold-out";

  return (
    <aside
      aria-label={fa ? "رزرو" : "Booking"}
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm lg:sticky lg:top-24"
    >
      <p className="text-overline text-muted-foreground">{fa ? "قیمت" : "Price"}</p>
      <p className="mt-1 font-display text-3xl tabular">
        {formatPrice(discounted, { locale })}
        <span className="ms-2 text-sm font-normal text-muted-foreground">
          {fa ? "برای هر نفر" : "per person"}
        </span>
      </p>
      {discountPercent > 0 ? (
        <p className="mt-0.5 text-sm text-muted-foreground">
          <s className="tabular">{formatPrice(unitPrice, { locale })}</s>
          <span className="ms-2 text-highlight">−{discountPercent}%</span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="text-muted-foreground">{fa ? "تاریخ حرکت" : "Departure"}</span>
          <select
            value={departureId}
            onChange={(event) => setDepartureId(event.target.value)}
            className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {departures.slice(0, 12).map((departure) => {
              const remaining = departure.capacity - departure.sold - departure.held;
              return (
                <option key={departure.id} value={departure.id} disabled={departure.status === "sold-out"}>
                  {formatDate(departure.startDate, locale, { style: "short" })} ·{" "}
                  {departure.status === "sold-out"
                    ? fa ? "تکمیل" : "Sold out"
                    : `${remaining} ${fa ? "صندلی" : "seats"}`}
                </option>
              );
            })}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Counter
            label={fa ? "بزرگسال" : "Adults"}
            value={adults}
            min={1}
            max={9 - children}
            onChange={setAdults}
          />
          <Counter
            label={fa ? "کودک" : "Children"}
            value={children}
            min={0}
            max={9 - adults - infants}
            onChange={setChildren}
          />
          <Counter
            label={fa ? "نوزاد" : "Infants"}
            value={infants}
            min={0}
            max={4 - infants}
            onChange={setInfants}
          />
        </div>

        <dl className="mt-1 space-y-1.5 border-t border-border pt-3 font-sans text-sm">
          <Row label={fa ? "جمع" : "Total"} value={formatPrice(total, { locale })} strong />
          <Row
            label={`${fa ? "پیش‌پرداخت" : "Deposit"} (${depositPercent}%)`}
            value={formatPrice(deposit, { locale })}
          />
          <Row
            label={fa ? "مانده" : "Balance later"}
            value={formatPrice(total - deposit, { locale })}
            muted
          />
        </dl>

        <button
          type="button"
          disabled={soldOut}
          className={cn(
            "mt-1 inline-flex h-12 items-center justify-center rounded-[var(--radius-control)]",
            "bg-primary font-sans text-sm font-semibold text-primary-foreground",
            "hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          )}
        >
          {soldOut
            ? fa ? "تکمیل شده" : "Sold out"
            : fa ? "رزرو کنید" : "Reserve now"}
        </button>

        <p className="text-center text-[11px] text-muted-foreground">
          {fa
            ? "پرداخت امن · لغو رایگان تا ۶۰ روز پیش از حرکت"
            : "Secure payment · free cancellation up to 60 days before"}
          {currencyLabel ? ` · ${currencyLabel}` : ""}
        </p>
      </div>
    </aside>
  );
}

function Counter({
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
    <div className="flex flex-col gap-1">
      <span className="font-sans text-xs text-muted-foreground">{label}</span>
      <div className="inline-flex h-11 items-center justify-between rounded-[var(--radius-control)] border border-input px-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`${label} −`}
          className="inline-flex size-8 items-center justify-center rounded-md font-sans text-lg text-foreground hover:bg-muted disabled:opacity-35"
        >
          −
        </button>
        <span className="font-sans text-sm tabular" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`${label} +`}
          className="inline-flex size-8 items-center justify-center rounded-md font-sans text-lg text-foreground hover:bg-muted disabled:opacity-35"
        >
          +
        </button>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  muted,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("text-muted-foreground", muted && "opacity-80")}>{label}</dt>
      <dd className={cn("tabular", strong ? "font-semibold text-foreground" : "text-foreground")}>
        {value}
      </dd>
    </div>
  );
}
