"use client";

import { useLocale, useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { EXTRA_OPTIONS } from "@/lib/checkout/extras";
import { KarvanImage } from "@/components/media/karvan-image";
import { cn } from "@/lib/cn";
import type { CheckoutDraft } from "./checkout-wizard";

/**
 * Step 2 — extras (brief §8.15). Insurance shows as comparison cards; the rest
 * as a simple list. Adding one updates the live total in the summary, because the
 * wizard recomputes the breakdown from this draft.
 */
export function ExtrasStep({
  draft,
  setDraft,
  travelerCount,
}: {
  draft: CheckoutDraft;
  setDraft: React.Dispatch<React.SetStateAction<CheckoutDraft>>;
  travelerCount: number;
}) {
  const t = useTranslations("checkout.extras");
  const locale = useLocale();
  const fa = locale === "fa";

  function toggle(id: string) {
    setDraft((current) => ({
      ...current,
      extras: current.extras.includes(id)
        ? current.extras.filter((value) => value !== id)
        : [...current.extras, id],
    }));
  }

  const insurance = EXTRA_OPTIONS.filter((extra) => extra.category === "insurance");
  const others = EXTRA_OPTIONS.filter((extra) => extra.category !== "insurance");

  return (
    <section aria-labelledby="extras-heading">
      <h1 id="extras-heading" className="font-display text-2xl">
        {t("title")}
      </h1>
      <p className="mt-1.5 max-w-prose font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <h2 className="mt-6 font-sans text-sm font-semibold">{t("insuranceTitle")}</h2>
      <p className="text-xs text-muted-foreground">{t("insuranceLede")}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {insurance.map((extra) => {
          const active = draft.extras.includes(extra.id);
          return (
            <button
              key={extra.id}
              type="button"
              onClick={() => toggle(extra.id)}
              aria-pressed={active}
              className={cn(
                "flex h-full flex-col rounded-[var(--radius-card)] border p-4 text-start",
                "transition-[border-color,background-color,box-shadow] duration-[var(--duration-2)] ease-[var(--ease-karvan)]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                active
                  ? "border-primary bg-primary-soft shadow-sm"
                  : "border-border bg-card hover:border-foreground/30",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-sans text-sm font-semibold">
                  {fa ? extra.nameFa : extra.nameEn}
                </span>
                <span
                  className={cn(
                    "inline-flex size-5 items-center justify-center rounded-full border",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                  aria-hidden="true"
                >
                  {active ? <Check className="size-3" /> : null}
                </span>
              </span>
              <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {fa ? extra.descriptionFa : extra.descriptionEn}
              </span>
              <span className="mt-auto pt-3 font-sans text-sm font-semibold tabular">
                {formatPrice(extra.priceCents, { locale })}
                <span className="ms-1 text-[11px] font-normal text-muted-foreground">
                  {t("perPerson")}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-8 font-sans text-sm font-semibold">{t("moreTitle")}</h2>
      <ul className="mt-2 flex flex-col divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card">
        {others.map((extra) => {
          const active = draft.extras.includes(extra.id);
          return (
            <li key={extra.id} className="flex items-center gap-3 p-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-[8px]">
                <KarvanImage id={extra.image} locale={locale} fill sizes="56px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-sm font-semibold">{fa ? extra.nameFa : extra.nameEn}</p>
                <p className="text-xs text-muted-foreground">{fa ? extra.descriptionFa : extra.descriptionEn}</p>
                <p className="mt-0.5 font-sans text-xs tabular text-foreground">
                  {formatPrice(extra.priceCents, { locale })}{" "}
                  <span className="text-muted-foreground">{t("perPerson")}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(extra.id)}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 font-sans text-xs font-semibold",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground hover:bg-muted",
                )}
              >
                {active ? <Check className="size-3" aria-hidden="true" /> : <Plus className="size-3" aria-hidden="true" />}
                {active ? t("added") : t("add")}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 font-sans text-xs text-muted-foreground">
        {travelerCount} {fa ? "مسافر" : travelerCount === 1 ? "traveller" : "travellers"}
      </p>
    </section>
  );
}
