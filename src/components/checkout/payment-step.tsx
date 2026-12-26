"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Field, Input } from "@/components/ui/input";
import { formatNumber, formatPrice } from "@/lib/format";
import { formatCountdown, type PricingBreakdown } from "@/lib/checkout/pricing";
import { USDT_DETAILS } from "@/lib/checkout/coupons";
import { COUNTRIES } from "@/lib/checkout/countries";
import { QrCode } from "./qr-code";
import { useNow } from "./hold-timer";
import { CardForm } from "./card-form";
import { BankPanel } from "./bank-panel";
import { cn } from "@/lib/cn";
import type { CheckoutDraft } from "./checkout-wizard";

const METHODS = [
  "card",
  "paypal",
  "apple-pay",
  "google-pay",
  "bank-transfer",
  "usdt",
] as const;

/**
 * Step 3 — payment (brief §8.15). The method picker, the card form (own file),
 * bank-transfer instructions (own file), the USDT QR with its rate countdown, the
 * pay-in-3 schedule, billing address, promo code and the terms checkbox.
 *
 * Nothing is charged: a template has no processor, and each method says so in one
 * line. The validation and the arithmetic are real, and come from
 * `src/lib/checkout`, so this screen cannot disagree with the order summary.
 */
export function PaymentStep({
  draft,
  setDraft,
  errors,
  translateError,
  breakdown,
  coupon,
  couponError,
  onApplyCoupon,
  reference,
}: {
  draft: CheckoutDraft;
  setDraft: React.Dispatch<React.SetStateAction<CheckoutDraft>>;
  errors: Record<string, string>;
  translateError: (code: string) => string;
  breakdown: PricingBreakdown;
  coupon: { code: string } | null;
  couponError: string | null;
  onApplyCoupon: () => void;
  reference: string;
}) {
  const t = useTranslations("checkout.payment");
  const locale = useLocale();
  const fa = locale === "fa";
  const payment = draft.payment;
  const err = (key: string) => (errors[key] ? translateError(errors[key]) : undefined);

  const [copied, copyText] = useCopied();
  const [usdtStart] = React.useState(() => Date.now());
  const nowMs = useNow(1000);
  const usdtLeft =
    nowMs === 0
      ? USDT_DETAILS.rateHoldSeconds
      : Math.max(0, USDT_DETAILS.rateHoldSeconds - Math.floor((nowMs - usdtStart) / 1000));

  const payAmount = payment.mode === "full" ? breakdown.totalCents : breakdown.depositDueCents;

  function patch(patchValue: Partial<typeof payment>) {
    setDraft((current) => ({ ...current, payment: { ...current.payment, ...patchValue } }));
  }

  return (
    <section aria-labelledby="payment-heading">
      <h1 id="payment-heading" className="font-display text-2xl">
        {t("title")}
      </h1>
      <p className="mt-1.5 max-w-prose font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <fieldset className="mt-6">
        <legend className="font-sans text-sm font-semibold">{t("modeLegend")}</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {(["deposit", "full"] as const).map((mode) => {
            const active = payment.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => patch({ mode })}
                aria-pressed={active}
                className={cn(
                  "rounded-[var(--radius-card)] border p-3 text-start",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                  active
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-card hover:border-foreground/30",
                )}
              >
                <span className="font-sans text-sm font-semibold">{t(`mode.${mode}` as never)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {mode === "deposit"
                    ? t("modeHint.deposit", {
                        amount: formatPrice(breakdown.depositDueCents, { locale }),
                        balance: formatPrice(breakdown.balanceDueCents, { locale }),
                      })
                    : t("modeHint.full")}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="font-sans text-sm font-semibold">{t("method")}</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={t("method")}>
          {METHODS.map((method) => {
            const active = payment.method === method;
            return (
              <button
                key={method}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => patch({ method })}
                className={cn(
                  "min-h-10 rounded-full border px-3 font-sans text-xs font-semibold",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground hover:bg-muted",
                )}
              >
                {t(`methods.${method}` as never)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {payment.method === "card" ? (
        <CardForm
          number={payment.cardNumber ?? ""}
          name={payment.cardName ?? ""}
          expiry={payment.cardExpiry ?? ""}
          cvc={payment.cardCvc ?? ""}
          onChange={patch}
          errors={errors}
          translateError={translateError}
          labels={{
            number: t("cardNumber"),
            name: t("cardName"),
            expiry: t("cardExpiry"),
            cvc: t("cardCvc"),
            hint: t("cardHint"),
            brands: {
              visa: t("cardBrand.visa"),
              mastercard: t("cardBrand.mastercard"),
              amex: t("cardBrand.amex"),
              unknown: t("cardBrand.unknown"),
            },
          }}
        />
      ) : null}

      {payment.method === "paypal" ? (
        <p className="mt-4 rounded-[var(--radius-control)] border border-border bg-card px-3 py-2 font-sans text-sm text-muted-foreground">
          {t("paypalHint")}
        </p>
      ) : null}

      {payment.method === "apple-pay" || payment.method === "google-pay" ? (
        <p className="mt-4 rounded-[var(--radius-control)] border border-border bg-card px-3 py-2 font-sans text-sm text-muted-foreground">
          {t("walletHint", { wallet: t(`methods.${payment.method}` as never) })}
        </p>
      ) : null}

      {payment.method === "bank-transfer" ? (
        <BankPanel
          labels={{
            title: t("bankTitle"),
            lede: t("bankLede"),
            name: t("bankName"),
            iban: t("bankIban"),
            swift: t("bankSwift"),
            reference: t("bankReference"),
            amount: t("bankAmount"),
            copy: t("copy"),
            copied: t("copied"),
          }}
          reference={reference}
          amountLabel={formatPrice(payAmount, { locale })}
          copied={copied}
          onCopy={copyText}
        />
      ) : null}

      {payment.method === "usdt" ? (
        <div className="mt-4 flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:flex-row sm:items-center">
          <QrCode value={USDT_DETAILS.address} label={t("usdtQr")} size={116} />
          <div className="min-w-0">
            <h2 className="font-sans text-sm font-semibold">{t("usdtTitle")}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("usdtLede")}</p>
            <p className="mt-2 break-all font-mono text-xs" dir="ltr">
              {USDT_DETAILS.address}
            </p>
            <button
              type="button"
              onClick={() => copyText(USDT_DETAILS.address, "usdt")}
              className="mt-1 inline-flex min-h-8 items-center gap-1 rounded-full border border-border px-2.5 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {t("copy")}
            </button>
            <p className="mt-2 font-sans text-xs font-semibold text-foreground">
              {t("usdtAmount")}:{" "}
              <span className="tabular" dir="ltr">
                {formatNumber(USDT_DETAILS.ratePerUsd * (payAmount / 100), locale, {
                  maximumFractionDigits: 2,
                })}{" "}
                USDT
              </span>
            </p>
            <p
              role="timer"
              className={cn(
                "mt-1 font-sans text-xs font-semibold",
                usdtLeft === 0 ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {t("usdtRate", { time: formatCountdown(usdtLeft) })}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 rounded-[var(--radius-card)] border border-dashed border-border p-4">
        <h2 className="font-sans text-sm font-semibold">{t("installments")}</h2>
        <p className="text-xs text-muted-foreground">{t("installmentsLede")}</p>
        <ol className="mt-2 grid gap-2 sm:grid-cols-3">
          {breakdown.instalments.map((amount, index) => (
            <li key={index} className="rounded-[var(--radius-control)] bg-muted/60 px-3 py-2">
              <span className="block font-sans text-[11px] text-muted-foreground">
                {t("installmentN", { n: index + 1 })}
                {index === 0 ? ` · ${t("today")}` : ""}
              </span>
              <span className="font-sans text-sm font-semibold tabular">
                {formatPrice(amount, { locale })}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <fieldset className="mt-6">
        <legend className="font-sans text-sm font-semibold">{t("billing")}</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Field label={t("country")} htmlFor="billing-country" required error={err("billingCountry")}>
            <select
              id="billing-country"
              value={payment.billingCountry}
              onChange={(event) => patch({ billingCountry: event.target.value })}
              className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {fa ? country.fa : country.en}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("postcode")} htmlFor="billing-postcode" required error={err("billingPostcode")}>
            <Input
              dir="ltr"
              autoComplete="postal-code"
              className="font-mono"
              value={payment.billingPostcode}
              onChange={(event) => patch({ billingPostcode: event.target.value })}
            />
          </Field>
        </div>
      </fieldset>

      <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-card p-4">
        <label htmlFor="coupon" className="font-sans text-sm font-semibold">
          {t("coupon")}
        </label>
        <div className="mt-2 flex gap-2">
          <Input
            id="coupon"
            dir="ltr"
            className="font-mono uppercase"
            placeholder={t("couponPlaceholder")}
            value={draft.couponCode}
            onChange={(event) =>
              setDraft((current) => ({ ...current, couponCode: event.target.value.toUpperCase() }))
            }
          />
          <button
            type="button"
            onClick={onApplyCoupon}
            className="min-h-11 shrink-0 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {t("apply")}
          </button>
        </div>
        {coupon ? (
          <p className="mt-2 inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-success">
            <Check className="size-3.5" aria-hidden="true" />
            {t("applied", { code: coupon.code })}
          </p>
        ) : null}
        {couponError ? (
          <p role="alert" className="mt-2 font-sans text-xs text-destructive">
            {couponError}
          </p>
        ) : null}
      </div>

      <label className="mt-6 flex items-start gap-2 font-sans text-sm">
        <input
          type="checkbox"
          checked={Boolean(payment.terms)}
          onChange={(event) => patch({ terms: event.target.checked as never })}
          aria-invalid={Boolean(errors.terms) || undefined}
          aria-describedby={errors.terms ? "terms-error" : undefined}
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
        />
        <span>
          {t("terms")}{" "}
          <a
            href={`/${locale}/legal/booking-conditions`}
            className="underline underline-offset-2 hover:text-primary"
          >
            {t("termsLink")}
          </a>
        </span>
      </label>
      {errors.terms ? (
        <p id="terms-error" role="alert" className="mt-1 font-sans text-xs text-destructive">
          {translateError(errors.terms)}
        </p>
      ) : null}
    </section>
  );
}

/** Copy-to-clipboard with a two-second "copied" state. */
function useCopied() {
  const [copied, setCopied] = React.useState<string | null>(null);
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = React.useCallback(async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard blocked (insecure context): the value stays readable.
    }
  }, []);

  return [copied, copy] as const;
}
