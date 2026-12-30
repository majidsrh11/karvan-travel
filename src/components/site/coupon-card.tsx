"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { Copy, Check } from "lucide-react";
import { formatDate, formatPrice } from "@/lib/format";
import type { Coupon } from "@/lib/schemas";

/**
 * Ticket-shaped coupon (brief §12 row 12). The code copies to the clipboard and
 * the button confirms in place; the perforation comes from the `.ticket` utility
 * so it is not an image. Dates and minimum spend are the seeded values, never
 * hard-coded copy.
 */
export function CouponCard({ coupon, featured }: { coupon: Coupon; featured?: boolean }) {
  const locale = useLocale();
  const fa = locale === "fa";
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="ticket relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm">
      <div className="flex items-stretch">
        <div className="flex-1 p-5">
          {featured ? (
            <p className="text-overline text-accent-ink">{fa ? "پیشنهاد ویژه" : "Featured offer"}</p>
          ) : null}
          <p className="mt-1 font-display text-xl leading-tight">
            {fa ? coupon.description.fa : coupon.description.en}
          </p>
          <dl className="mt-3 space-y-1 font-sans text-xs text-muted-foreground">
            <div className="flex justify-between gap-2">
              <dt>{fa ? "حداقل خرید" : "Min spend"}</dt>
              <dd className="tabular">{formatPrice(coupon.minSpendCents, { locale })}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{fa ? "پایان" : "Ends"}</dt>
              <dd className="tabular">
                {formatDate(coupon.endsAt.slice(0, 10), locale, { style: "short" })}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{fa ? "استفاده‌شده" : "Redeemed"}</dt>
              <dd className="tabular">
                {coupon.redemptions}
                {coupon.maxRedemptions ? ` / ${coupon.maxRedemptions}` : ""}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex w-32 shrink-0 flex-col items-center justify-center gap-2 border-s border-dashed border-border bg-primary-soft px-3">
          <p className="font-mono text-sm font-bold tracking-wider" dir="ltr">
            {coupon.code}
          </p>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-sans text-[11px] font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {copied ? (
              <>
                <Check className="size-3" aria-hidden="true" />
                {fa ? "کپی شد" : "Copied"}
              </>
            ) : (
              <>
                <Copy className="size-3" aria-hidden="true" />
                {fa ? "کپی" : "Copy"}
              </>
            )}
          </button>
          <span aria-live="polite" className="sr-only">
            {copied ? (fa ? "کد کپی شد" : "Code copied") : ""}
          </span>
        </div>
      </div>
    </article>
  );
}
