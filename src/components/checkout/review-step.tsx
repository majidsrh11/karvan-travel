"use client";

import { useLocale, useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { formatDate, formatPrice } from "@/lib/format";
import type { PricingBreakdown } from "@/lib/checkout/pricing";
import type { Departure, Tour } from "@/lib/schemas";
import { countryName } from "@/lib/checkout/countries";
import type { CheckoutStep } from "@/lib/checkout/steps";
import type { CheckoutDraft } from "./checkout-wizard";
import type { SummaryExtra } from "./order-summary";

/**
 * Step 4 — review (brief §8.15). Everything is shown as a short editable block
 * with an "Edit" link that jumps back to the step that owns it; nothing is
 * charged until the button at the bottom of the wizard is pressed.
 */
export function ReviewStep({
  draft,
  tour,
  departure,
  breakdown,
  extras,
  couponCode,
  onEdit,
}: {
  draft: CheckoutDraft;
  tour: Tour;
  departure: Departure | null;
  breakdown: PricingBreakdown;
  extras: SummaryExtra[];
  couponCode: string | null;
  onEdit: (step: CheckoutStep) => void;
}) {
  const t = useTranslations("checkout.review");
  const tp = useTranslations("checkout.payment");
  const locale = useLocale();
  const fa = locale === "fa";

  const methodLabels: Record<string, string> = {
    card: tp("methods.card"),
    paypal: tp("methods.paypal"),
    "apple-pay": tp("methods.apple-pay"),
    "google-pay": tp("methods.google-pay"),
    "bank-transfer": tp("methods.bank-transfer"),
    usdt: tp("methods.usdt"),
  };

  return (
    <section aria-labelledby="review-heading">
      <h1 id="review-heading" className="font-display text-2xl">
        {t("title")}
      </h1>
      <p className="mt-1.5 max-w-prose font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <Block
        title={fa ? tour.title.fa : tour.title.en}
        onEdit={() => onEdit("travelers")}
        editLabel={t("edit")}
        meta={[
          departure ? formatDate(departure.startDate, locale) : "—",
          `${breakdown.travelerCount} ${fa ? "مسافر" : breakdown.travelerCount === 1 ? "traveller" : "travellers"}`,
          couponCode ? `${couponCode}` : null,
        ].filter(Boolean) as string[]}
      />

      <Block
        title={t("travelersList")}
        onEdit={() => onEdit("travelers")}
        editLabel={t("edit")}
        meta={draft.travelers.travelers.map(
          (traveler) =>
            `${traveler.firstName} ${traveler.lastName} · ${countryName(traveler.nationality, locale)}`,
        )}
      >
        <p className="font-sans text-xs text-muted-foreground">
          {draft.travelers.leadEmail} · <span dir="ltr">{draft.travelers.leadPhone}</span>
        </p>
      </Block>

      <Block
        title={fa ? "افزودنی‌ها" : "Extras"}
        onEdit={() => onEdit("extras")}
        editLabel={t("edit")}
        meta={
          extras.length > 0
            ? extras.map(
                (extra) =>
                  `${extra.label} × ${extra.quantity} · ${formatPrice(extra.priceCents * extra.quantity, { locale })}`,
              )
            : [fa ? "هیچ افزودنی‌ای انتخاب نشده" : "No extras added"]
        }
      />

      <Block
        title={t("paymentLine")}
        onEdit={() => onEdit("payment")}
        editLabel={t("edit")}
        meta={[
          draft.payment.mode === "full" ? tp("mode.full") : tp("mode.deposit"),
          methodLabels[draft.payment.method] ?? draft.payment.method,
          `${formatPrice(breakdown.depositDueCents, { locale })} ${fa ? "امروز" : "today"}`,
        ]}
      />
    </section>
  );
}

function Block({
  title,
  meta,
  children,
  onEdit,
  editLabel,
}: {
  title: string;
  meta: string[];
  children?: React.ReactNode;
  onEdit: () => void;
  editLabel: string;
}) {
  return (
    <div className="mt-4 rounded-[var(--radius-card)] border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-sans text-sm font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <Pencil className="size-3" aria-hidden="true" />
          {editLabel}
        </button>
      </div>
      <ul className="mt-1.5 space-y-0.5 font-sans text-xs text-muted-foreground">
        {meta.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {children}
    </div>
  );
}
