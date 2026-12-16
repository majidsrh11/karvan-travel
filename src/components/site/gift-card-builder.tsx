"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Gift } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

const AMOUNTS = [10000, 25000, 50000, 100000];
const DESIGNS = ["desert", "silk", "tile", "saffron"] as const;

/**
 * Gift card builder (brief §8.14). The preview updates as you type, which is the
 * whole point of a gift product: you are buying a thing you will not see until
 * someone else opens it.
 */
export function GiftCardBuilder({ locale }: { locale: string }) {
  const t = useTranslations("giftCards");
  const fa = locale === "fa";
  const [amount, setAmount] = React.useState(25000);
  const [design, setDesign] = React.useState<(typeof DESIGNS)[number]>("desert");
  const [recipient, setRecipient] = React.useState("");
  const [message, setMessage] = React.useState("");

  const designClass: Record<(typeof DESIGNS)[number], string> = {
    desert: "bg-[linear-gradient(135deg,var(--primary)_0%,var(--night)_100%)]",
    silk: "bg-[linear-gradient(135deg,var(--accent)_0%,var(--highlight)_100%)]",
    tile: "bg-[linear-gradient(135deg,var(--lapis)_0%,var(--primary)_100%)]",
    saffron: "bg-[linear-gradient(135deg,var(--accent)_0%,var(--sand-600,#b06b31)_100%)]",
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form className="flex flex-col gap-5" onSubmit={(event) => event.preventDefault()}>
        <fieldset>
          <legend className="text-overline text-muted-foreground">{t("amount")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {AMOUNTS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={amount === value}
                onClick={() => setAmount(value)}
                className={cn(
                  "rounded-[var(--radius-control)] border px-4 py-2 font-sans text-sm tabular",
                  amount === value
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-foreground hover:border-foreground/30",
                )}
              >
                {formatPrice(value, { locale })}
              </button>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-2 font-sans text-sm">
            <span className="text-muted-foreground">{fa ? "مبلغ دیگر" : "Custom"}</span>
            <input
              type="number"
              min={2500}
              step={2500}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value) || 0)}
              className="h-10 w-32 rounded-[var(--radius-control)] border border-input bg-card px-3 tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
        </fieldset>

        <fieldset>
          <legend className="text-overline text-muted-foreground">{fa ? "طرح" : "Design"}</legend>
          <div className="mt-2 flex gap-2">
            {DESIGNS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={design === value}
                aria-label={value}
                onClick={() => setDesign(value)}
                className={cn(
                  "size-10 rounded-full border-2",
                  designClass[value],
                  design === value ? "border-foreground" : "border-transparent",
                )}
              />
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="font-medium">{t("recipient")}</span>
          <input
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>

        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="font-medium">{t("message")}</span>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            className="resize-y rounded-[var(--radius-control)] border border-input bg-card px-3 py-2 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>

        <button
          type="submit"
          className="h-12 rounded-[var(--radius-control)] bg-primary font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
        >
          {t("buy")}
        </button>
      </form>

      <div>
        <p className="mb-3 text-overline text-muted-foreground">{t("preview")}</p>
        <div
          className={cn(
            "ticket relative overflow-hidden rounded-[var(--radius-media)] p-6 text-white shadow-lg",
            designClass[design],
          )}
        >
          <div className="grain absolute inset-0" aria-hidden="true" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-overline text-white/70">Karvan</p>
              <p className="mt-1 font-display text-2xl">{fa ? "کارت هدیه" : "Gift card"}</p>
            </div>
            <Gift className="size-6 opacity-70" aria-hidden="true" />
          </div>
          <p className="relative mt-8 font-display text-4xl tabular">
            {formatPrice(amount, { locale })}
          </p>
          {recipient ? (
            <p className="relative mt-2 text-sm text-white/85">
              {fa ? "برای" : "For"} {recipient}
            </p>
          ) : null}
          {message ? (
            <p className="relative mt-1 text-sm text-white/75">“{message}”</p>
          ) : null}
          <p className="relative mt-8 font-mono text-xs tracking-widest text-white/60" dir="ltr">
            KRN-GIFT-••••
          </p>
        </div>
      </div>
    </div>
  );
}
