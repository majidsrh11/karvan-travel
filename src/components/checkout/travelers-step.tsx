"use client";

import { useLocale, useTranslations } from "next-intl";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { Field, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/checkout/countries";
import { passportExpiresTooSoon } from "@/lib/checkout/pricing";
import { MAX_TRAVELERS_PER_BOOKING } from "@/lib/checkout/pricing";
import type { TravelerInput } from "@/lib/checkout/steps";
import type { CheckoutDraft } from "./checkout-wizard";

/**
 * Step 1 — travellers (brief §8.15). Every row is the same shape the
 * `Traveler` schema stores, so "save to my travellers" has nothing to transform,
 * and a passport that expires within six months of the return date shows the
 * warning inline rather than after the booking.
 */
export function TravelersStep({
  draft,
  setDraft,
  errors,
  translateError,
}: {
  draft: CheckoutDraft;
  setDraft: React.Dispatch<React.SetStateAction<CheckoutDraft>>;
  errors: Record<string, string>;
  translateError: (code: string) => string;
}) {
  const t = useTranslations("checkout.travelers");
  const locale = useLocale();
  const fa = locale === "fa";

  const travelers = draft.travelers.travelers;

  function patchTraveler(index: number, patch: Partial<TravelerInput>) {
    setDraft((current) => ({
      ...current,
      travelers: {
        ...current.travelers,
        travelers: current.travelers.travelers.map((traveler, at) =>
          at === index ? { ...traveler, ...patch } : traveler,
        ),
      },
    }));
  }

  function addTraveler() {
    setDraft((current) => {
      if (current.travelers.travelers.length >= MAX_TRAVELERS_PER_BOOKING) return current;
      const last = current.travelers.travelers.at(-1);
      return {
        ...current,
        travelers: {
          ...current.travelers,
          travelers: [
            ...current.travelers.travelers,
            {
              title: "mr",
              firstName: "",
              lastName: "",
              gender: "undisclosed",
              dateOfBirth: "",
              nationality: last?.nationality ?? "IR",
              passportNumber: "",
              passportExpiry: "",
              dietary: "",
            },
          ],
        },
      };
    });
  }

  function removeTraveler(index: number) {
    setDraft((current) => {
      if (current.travelers.travelers.length <= 1) return current;
      return {
        ...current,
        travelers: {
          ...current.travelers,
          travelers: current.travelers.travelers.filter((_, at) => at !== index),
        },
      };
    });
  }

  const err = (key: string) => (errors[key] ? translateError(errors[key]) : undefined);

  return (
    <section aria-labelledby="travelers-heading">
      <h1 id="travelers-heading" className="font-display text-2xl">
        {t("title")}
      </h1>
      <p className="mt-1.5 max-w-prose font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <fieldset className="mt-6 rounded-[var(--radius-card)] border border-border bg-card p-4">
        <legend className="px-1 font-sans text-sm font-semibold">{t("contact")}</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label={t("email")} htmlFor="lead-email" required error={err("leadEmail")}>
            <Input
              type="email"
              dir="ltr"
              autoComplete="email"
              value={draft.travelers.leadEmail}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  travelers: { ...current.travelers, leadEmail: event.target.value },
                }))
              }
            />
          </Field>
          <Field label={t("phone")} htmlFor="lead-phone" required error={err("leadPhone")}>
            <Input
              type="tel"
              dir="ltr"
              autoComplete="tel"
              value={draft.travelers.leadPhone}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  travelers: { ...current.travelers, leadPhone: event.target.value },
                }))
              }
            />
          </Field>
        </div>
      </fieldset>

      <div className="mt-4 flex flex-col gap-4">
        {travelers.map((traveler, index) => {
          const prefix = `travelers.${index}`;
          const expiresSoon =
            /^\d{4}-\d{2}-\d{2}$/u.test(traveler.passportExpiry) &&
            passportExpiresTooSoon(traveler.passportExpiry, futureDateISO(240));
          return (
            <fieldset
              key={index}
              className="rounded-[var(--radius-card)] border border-border bg-card p-4"
            >
              <legend className="flex items-center gap-2 px-1 font-sans text-sm font-semibold">
                {index === 0 ? t("lead") : t("travelerN", { n: index + 1 })}
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => removeTraveler(index)}
                    className="inline-flex items-center gap-1 rounded px-1 text-xs font-normal text-muted-foreground hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    {t("removeTraveler")}
                  </button>
                ) : null}
              </legend>

              <div className="mt-2 grid gap-4 sm:grid-cols-6">
                <Field label={t("titleField")} htmlFor={`${prefix}-title`} className="sm:col-span-1">
                  <select
                    id={`${prefix}-title`}
                    value={traveler.title}
                    onChange={(event) => patchTraveler(index, { title: event.target.value as TravelerInput["title"] })}
                    className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    {(["mr", "ms", "mx"] as const).map((title) => (
                      <option key={title} value={title}>
                        {t(`titles.${title}` as never)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label={t("firstName")}
                  htmlFor={`${prefix}-first`}
                  required
                  error={err(`${prefix}.firstName`)}
                  className="sm:col-span-2.5"
                >
                  <Input
                    autoComplete="given-name"
                    value={traveler.firstName}
                    onChange={(event) => patchTraveler(index, { firstName: event.target.value })}
                  />
                </Field>

                <Field
                  label={t("lastName")}
                  htmlFor={`${prefix}-last`}
                  required
                  error={err(`${prefix}.lastName`)}
                  className="sm:col-span-2.5"
                >
                  <Input
                    autoComplete="family-name"
                    value={traveler.lastName}
                    onChange={(event) => patchTraveler(index, { lastName: event.target.value })}
                  />
                </Field>

                <Field label={t("gender")} htmlFor={`${prefix}-gender`} className="sm:col-span-2">
                  <select
                    id={`${prefix}-gender`}
                    value={traveler.gender}
                    onChange={(event) =>
                      patchTraveler(index, { gender: event.target.value as TravelerInput["gender"] })
                    }
                    className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    {(["female", "male", "undisclosed"] as const).map((gender) => (
                      <option key={gender} value={gender}>
                        {t(`genders.${gender}` as never)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label={t("dob")}
                  htmlFor={`${prefix}-dob`}
                  required
                  error={err(`${prefix}.dateOfBirth`)}
                  className="sm:col-span-2"
                >
                  <Input
                    type="date"
                    dir="ltr"
                    value={traveler.dateOfBirth}
                    onChange={(event) => patchTraveler(index, { dateOfBirth: event.target.value })}
                  />
                </Field>

                <Field
                  label={t("nationality")}
                  htmlFor={`${prefix}-nationality`}
                  required
                  error={err(`${prefix}.nationality`)}
                  className="sm:col-span-2"
                >
                  <select
                    id={`${prefix}-nationality`}
                    value={traveler.nationality}
                    onChange={(event) => patchTraveler(index, { nationality: event.target.value })}
                    className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    {COUNTRIES.map((country) => (
                      <option key={country.code} value={country.code}>
                        {fa ? country.fa : country.en}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label={t("passportNumber")}
                  htmlFor={`${prefix}-passport`}
                  required
                  error={err(`${prefix}.passportNumber`)}
                  className="sm:col-span-3"
                >
                  <Input
                    dir="ltr"
                    className="font-mono uppercase"
                    value={traveler.passportNumber}
                    onChange={(event) =>
                      patchTraveler(index, { passportNumber: event.target.value.toUpperCase() })
                    }
                  />
                </Field>

                <Field
                  label={t("passportExpiry")}
                  htmlFor={`${prefix}-expiry`}
                  required
                  error={err(`${prefix}.passportExpiry`)}
                  className="sm:col-span-3"
                >
                  <Input
                    type="date"
                    dir="ltr"
                    value={traveler.passportExpiry}
                    onChange={(event) => patchTraveler(index, { passportExpiry: event.target.value })}
                  />
                </Field>

                <Field
                  label={t("dietary")}
                  htmlFor={`${prefix}-dietary`}
                  hint={t("dietaryHint")}
                  className="sm:col-span-6"
                >
                  <Input
                    value={traveler.dietary ?? ""}
                    onChange={(event) => patchTraveler(index, { dietary: event.target.value })}
                  />
                </Field>
              </div>

              {expiresSoon ? (
                <p className="mt-3 flex items-start gap-2 rounded-[var(--radius-control)] bg-warning/10 px-3 py-2 font-sans text-xs text-warning">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {t("passportWarning")}
                </p>
              ) : null}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={addTraveler}
          disabled={travelers.length >= MAX_TRAVELERS_PER_BOOKING}
        >
          <Plus className="size-4" aria-hidden="true" />
          {t("addTraveler")}
        </Button>

        <label className="inline-flex items-center gap-2 font-sans text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={Boolean(draft.travelers.saveToTravelers)}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                travelers: { ...current.travelers, saveToTravelers: event.target.checked },
              }))
            }
            className="size-4 accent-[var(--primary)]"
          />
          {t("saveToTravelers")}
        </label>
      </div>
    </section>
  );
}

/** A date `days` from today as YYYY-MM-DD, for the passport-expiry comparison. */
function futureDateISO(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}
