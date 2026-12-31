"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { Copy, Check, Info } from "lucide-react";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Tooltip, TooltipProvider } from "@/components/ui/overlays";
import type { Coupon } from "@/lib/schemas";

/** Fixed particle layout for the copy confetti: no randomness at render (L-021). */
const CONFETTI = [
  { x: "-38px", y: "-34px", r: "-50deg", color: "var(--accent)" },
  { x: "30px", y: "-40px", r: "60deg", color: "var(--primary)" },
  { x: "-46px", y: "6px", r: "90deg", color: "var(--highlight)" },
  { x: "44px", y: "10px", r: "-80deg", color: "var(--accent)" },
  { x: "-18px", y: "42px", r: "45deg", color: "var(--primary)" },
  { x: "24px", y: "46px", r: "-60deg", color: "var(--highlight)" },
  { x: "0px", y: "-48px", r: "120deg", color: "var(--primary)" },
  { x: "10px", y: "52px", r: "70deg", color: "var(--accent)" },
];

/**
 * Ticket-shaped coupon (brief §12 row 12, §8.1 coupon rail). The code copies to
 * the clipboard with a tear-off nudge and a one-shot confetti burst; the stub
 * confirms in place. Terms live in a tooltip built from the seeded coupon, and
 * the perforation comes from the `.ticket` utility so it is not an image.
 */
export function CouponCard({ coupon, featured }: { coupon: Coupon; featured?: boolean }) {
  const locale = useLocale();
  const fa = locale === "fa";
  const [copied, setCopied] = React.useState(false);
  const [burst, setBurst] = React.useState(0);

  async function copy() {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setBurst((count) => count + 1);
      window.setTimeout(() => setCopied(false), 2000);
      window.setTimeout(() => setBurst(0), 700);
    } catch {
      setCopied(false);
    }
  }

  const discount =
    coupon.kind === "percent"
      ? `${coupon.value}%`
      : coupon.kind === "fixed"
        ? formatPrice(coupon.value, { locale })
        : fa
          ? "خدمت رایگان"
          : "Free extra";
  const terms = [
    `${fa ? "تخفیف" : "Discount"}: ${discount}`,
    `${fa ? "حداقل خرید" : "Min spend"}: ${formatPrice(coupon.minSpendCents, { locale })}`,
    `${fa ? "معتبر تا" : "Valid until"}: ${formatDate(coupon.endsAt.slice(0, 10), locale, { style: "short" })}`,
    coupon.firstBookingOnly
      ? fa
        ? "فقط برای اولین رزرو"
        : "First booking only"
      : fa
        ? "برای همهٔ رزروها"
        : "All bookings",
    coupon.maxRedemptions
      ? fa
        ? `سقف ${coupon.maxRedemptions} بار استفاده`
        : `Limited to ${coupon.maxRedemptions} redemptions`
      : fa
        ? "بدون سقف استفاده"
        : "No redemption limit",
  ].join(" · ");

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
          <div className="mt-3">
            <TooltipProvider>
              <Tooltip content={terms}>
                <span className="inline-flex cursor-help items-center gap-1 font-sans text-[11px] font-semibold text-primary underline decoration-dotted underline-offset-4">
                  <Info className="size-3" aria-hidden="true" />
                  {fa ? "شرایط استفاده" : "Terms"}
                </span>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        <div
          className={cn(
            "relative flex w-32 shrink-0 flex-col items-center justify-center gap-2 border-s border-dashed border-border bg-primary-soft px-3",
            copied && "animate-coupon-tear motion-reduce:animate-none",
          )}
        >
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
          {burst > 0 ? (
            <span
              key={burst}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 motion-reduce:hidden"
            >
              {CONFETTI.map((particle, index) => (
                <span
                  key={index}
                  className="absolute block size-1.5 rounded-[2px] animate-coupon-confetti"
                  style={
                    {
                      backgroundColor: particle.color,
                      "--confetti-x": particle.x,
                      "--confetti-y": particle.y,
                      "--confetti-r": particle.r,
                    } as React.CSSProperties
                  }
                />
              ))}
            </span>
          ) : null}
          <span aria-live="polite" className="sr-only">
            {copied ? (fa ? "کد کپی شد" : "Code copied") : ""}
          </span>
        </div>
      </div>
    </article>
  );
}
