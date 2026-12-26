"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDate, formatPrice } from "@/lib/format";
import type { PricingBreakdown } from "@/lib/checkout/pricing";
import type { Tour } from "@/lib/schemas";
import { KarvanImage } from "@/components/media/karvan-image";
import { HoldTimer } from "./hold-timer";
import { cn } from "@/lib/cn";

export interface SummaryExtra {
  id: string;
  label: string;
  priceCents: number;
  quantity: number;
}

/**
 * Persistent order summary (brief §8.15): tour, dates, travellers, add-ons,
 * coupon, the full price breakdown, deposit vs balance and the hold timer. It is
 * the same component on every step so the numbers never drift between screens.
 */
export function OrderSummary({
  tour,
  departureDate,
  breakdown,
  extras,
  couponCode,
  giftCardCents,
  holdStartedAt,
  className,
}: {
  tour: Tour;
  departureDate: string | null;
  breakdown: PricingBreakdown;
  extras: SummaryExtra[];
  couponCode: string | null;
  giftCardCents: number;
  holdStartedAt: number | null;
  className?: string;
}) {
  const t = useTranslations("checkout.summary");
  const locale = useLocale();
  const fa = locale === "fa";

  return (
    <aside
      aria-label={t("title")}
      className={cn(
        "rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm",
        className,
      )}
    >
      <h2 className="font-display text-xl">{t("title")}</h2>

      <div className="mt-3 flex gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-[10px]">
          <KarvanImage id={tour.images[0]} locale={locale} fill sizes="80px" />
        </div>
        <div className="min-w-0">
          <p className="font-sans text-sm font-semibold leading-snug text-foreground">
            {fa ? tour.title.fa : tour.title.en}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tour.durationDays} {fa ? "روز" : "days"} ·{" "}
            {tour.groupType === "private"
              ? fa ? "خصوصی" : "Private"
              : tour.groupType === "family"
                ? fa ? "خانوادگی" : "Family"
                : fa ? "گروه کوچک" : "Small group"}
          </p>
          {departureDate ? (
            <p className="mt-1 font-mono text-xs text-foreground/80" dir="ltr">
              {formatDate(departureDate, locale, { style: "short" })}
            </p>
          ) : null}
        </div>
      </div>

      <dl className="mt-4 space-y-1.5 border-t border-border pt-3 font-sans text-sm">
        <Row
          label={t("travelers")}
          value={`${breakdown.travelerCount}`}
        />
        <Row label={t("subtotal")} value={formatPrice(breakdown.subtotal, { locale })} />

        {extras.map((extra) => (
          <Row
            key={extra.id}
            label={`${extra.label} × ${extra.quantity}`}
            value={formatPrice(extra.priceCents * extra.quantity, { locale })}
            muted
          />
        ))}

        {breakdown.couponDiscount > 0 ? (
          <Row
            label={`${t("discount")} · ${couponCode}`}
            value={`−${formatPrice(breakdown.couponDiscount, { locale })}`}
            accent
          />
        ) : null}

        {giftCardCents > 0 && breakdown.giftCardApplied > 0 ? (
          <Row
            label={t("giftCard")}
            value={`−${formatPrice(breakdown.giftCardApplied, { locale })}`}
            accent
          />
        ) : null}
      </dl>

      <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
        <span className="font-sans text-sm font-semibold text-foreground">{t("total")}</span>
        <span className="font-display text-2xl tabular text-foreground">
          {formatPrice(breakdown.totalCents, { locale })}
        </span>
      </div>

      <dl className="mt-2 space-y-1 font-sans text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">{t("deposit")}</dt>
          <dd className="tabular font-semibold text-foreground">
            {formatPrice(breakdown.depositDueCents, { locale })}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">{t("balance")}</dt>
          <dd className="tabular text-foreground">
            {formatPrice(breakdown.balanceDueCents, { locale })}
          </dd>
        </div>
      </dl>

      {holdStartedAt !== null ? (
        <HoldTimer
          startedAtMs={holdStartedAt}
          label={t("hold", { time: "{time}" })}
          expiredLabel={t("holdExpired")}
          className="mt-4"
        />
      ) : null}

      <p className="mt-3 font-sans text-[11px] leading-relaxed text-muted-foreground">
        {t("cancellation")}
      </p>
    </aside>
  );
}

function Row({
  label,
  value,
  muted,
  accent,
}: {
  label: string;
  value: string;
  muted?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("min-w-0 truncate text-muted-foreground", muted && "opacity-80")}>
        {label}
      </dt>
      <dd
        className={cn(
          "shrink-0 tabular",
          accent ? "text-success" : "text-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
