"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CURRENCIES, type CurrencyCode } from "@/lib/format";
import { errorsByField, onboardingSchema, PACES, TRAVEL_INTERESTS } from "@/lib/auth/validation";
import { useCurrencyStore } from "@/stores/currency-store";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/cn";

const BUDGET_PRESETS = [150_000, 300_000, 500_000, 1_000_000];

/**
 * Onboarding (brief §8.16): three steps — interests, budget & pace, home airport
 * + currency/language — that end on the home page. The answers are validated
 * with `onboardingSchema` on the last step, so an empty interest list or an
 * airport that is not three letters shows an inline error instead of a silent
 * "done".
 */
export function OnboardingForm() {
  const t = useTranslations("auth.onboarding");
  const te = useTranslations("forms.errors");
  const router = useRouter();
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const completeOnboarding = useSession((state) => state.completeOnboarding);

  const [step, setStep] = React.useState(0);
  const [interests, setInterests] = React.useState<string[]>([]);
  const [budgetCents, setBudgetCents] = React.useState(300_000);
  const [pace, setPace] = React.useState<(typeof PACES)[number]>("balanced");
  const [airport, setAirport] = React.useState("");
  const [currency, setCurrencyChoice] = React.useState<CurrencyCode>("USD");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  function toggleInterest(id: string) {
    setInterests((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length >= 4
          ? current
          : [...current, id],
    );
  }

  function finish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = onboardingSchema.safeParse({ interests, budgetCents, pace, airport });
    if (!parsed.success) {
      setErrors(errorsByField(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    setCurrency(currency);
    completeOnboarding();
    window.setTimeout(() => {
      router.push("/");
    }, 350);
  }

  const err = (key: string) => (errors[key] ? te(errors[key] as never) : undefined);

  if (step < 2) {
    return (
      <div>
        <p className="font-sans text-xs font-semibold text-primary">
          {t("step", { current: step + 1, total: 3 })}
        </p>
        <h1 className="mt-1 font-display text-3xl">
          {step === 0 ? t("interests.title") : t("budget.title")}
        </h1>
        <p className="mt-1.5 font-sans text-sm text-muted-foreground">
          {step === 0 ? t("interests.lede") : t("budget.lede")}
        </p>

        <div className="mt-5 flex flex-col gap-5">
          {step === 0 ? (
            <div className="flex flex-wrap gap-2">
              {TRAVEL_INTERESTS.map((interest) => {
                const active = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInterest(interest)}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 font-sans text-sm",
                      active
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border text-muted-foreground hover:border-foreground/30",
                    )}
                  >
                    {active ? <Check className="size-3.5" aria-hidden="true" /> : null}
                    {t(`interests.${interest}` as never)}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={budgetCents === preset}
                    onClick={() => setBudgetCents(preset)}
                    className={cn(
                      "min-h-10 rounded-full border px-3 font-sans text-sm tabular",
                      budgetCents === preset
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border text-muted-foreground hover:border-foreground/30",
                    )}
                  >
                    ${(preset / 100).toLocaleString("en-US")}
                  </button>
                ))}
              </div>

              <fieldset>
                <legend className="font-sans text-sm font-medium">{t("budget.pace")}</legend>
                <div className="mt-2 flex flex-col gap-2">
                  {PACES.map((value) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-[var(--radius-control)] border p-3 font-sans text-sm",
                        pace === value ? "border-primary bg-primary-soft" : "border-border",
                      )}
                    >
                      <input
                        type="radio"
                        name="pace"
                        value={value}
                        checked={pace === value}
                        onChange={() => setPace(value)}
                        className="mt-0.5 size-4 accent-[var(--primary)]"
                      />
                      {t(`budget.pacies.${value}` as never)}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {errors.interests ? (
            <p role="alert" className="font-sans text-xs text-destructive">
              {err("interests")}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
            >
              {t("back")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (step === 0 && interests.length === 0) {
                  setErrors({ interests: "interestsRequired" });
                  return;
                }
                setErrors({});
                setStep(step + 1);
              }}
            >
              {t("next")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="font-sans text-xs font-semibold text-primary">
        {t("step", { current: 3, total: 3 })}
      </p>
      <h1 className="mt-1 font-display text-3xl">{t("home.title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("home.lede")}</p>

      <form noValidate onSubmit={finish} className="mt-5 flex flex-col gap-4">
        <Field
          label={t("home.airport")}
          htmlFor="onboarding-airport"
          required
          hint={t("home.airportHint")}
          error={err("airport")}
        >
          <Input
            dir="ltr"
            className="font-mono uppercase"
            maxLength={3}
            value={airport}
            onChange={(event) => setAirport(event.target.value.toUpperCase())}
          />
        </Field>

        <Field label={t("home.currency")} htmlFor="onboarding-currency">
          <select
            id="onboarding-currency"
            value={currency}
            onChange={(event) => setCurrencyChoice(event.target.value as CurrencyCode)}
            className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label.en} ({item.symbol})
              </option>
            ))}
          </select>
        </Field>

        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={() => setStep(1)}>
            {t("step", { current: 3, total: 3 }) || ""}
          </Button>
          <Button type="submit" size="lg" loading={busy}>
            {busy ? t("finishing") : t("finish")}
          </Button>
        </div>
      </form>
    </div>
  );
}
