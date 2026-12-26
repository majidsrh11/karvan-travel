"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { COUNTRIES } from "@/lib/checkout/countries";
import {
  errorsByField,
  passwordChecks,
  passwordStrength,
  registerSchema,
} from "@/lib/auth/validation";
import { cn } from "@/lib/cn";

/**
 * Register (brief §8.16): name, email, password with a strength meter and a rules
 * checklist, country, marketing opt-in and terms. Success goes to
 * `/verify-email` with the address in the query string, which is exactly what a
 * real signup does — the demo just skips the outbound mail.
 */
export function RegisterForm() {
  const t = useTranslations("auth.register");
  const te = useTranslations("forms.errors");
  const router = useRouter();

  const [values, setValues] = React.useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    country: "IR",
    marketing: true,
    terms: false,
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  const checks = passwordChecks(values.password);
  const strength = passwordStrength(values.password);

  function set<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse({ ...values, terms: values.terms });
    if (!parsed.success) {
      setErrors(errorsByField(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
  }

  const err = (key: string) => (errors[key] ? te(errors[key] as never) : undefined);

  return (
    <div>
      <h1 className="font-display text-3xl">{t("title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <form noValidate onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field label={t("name")} htmlFor="register-name" required error={err("name")}>
          <Input
            autoComplete="name"
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>

        <Field label={t("email")} htmlFor="register-email" required error={err("email")}>
          <Input
            type="email"
            dir="ltr"
            autoComplete="email"
            value={values.email}
            onChange={(event) => set("email", event.target.value)}
          />
        </Field>

        <div>
          <Field label={t("password")} htmlFor="register-password" required error={err("password")}>
            <Input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={values.password}
              onChange={(event) => set("password", event.target.value)}
            />
          </Field>

          {/* Strength meter + rules checklist */}
          <div className="mt-2" aria-live="polite">
            <div className="flex items-center gap-2">
              <span className="font-sans text-[11px] text-muted-foreground">
                {t("strength.label")}
              </span>
              <div className="flex flex-1 gap-1" aria-hidden="true">
                {[0, 1, 2].map((index) => {
                  const filled =
                    (strength === "weak" && index === 0) ||
                    (strength === "fair" && index < 2) ||
                    strength === "strong";
                  return (
                    <span
                      key={index}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        filled
                          ? strength === "weak"
                            ? "bg-destructive"
                            : strength === "fair"
                              ? "bg-warning"
                              : "bg-success"
                          : "bg-muted",
                      )}
                    />
                  );
                })}
              </div>
              <span className="font-sans text-[11px] font-semibold text-foreground">
                {t(`strength.${strength}` as never)}
              </span>
            </div>

            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-sans text-[11px]">
              {(
                [
                  ["length", checks.length],
                  ["letter", checks.letter],
                  ["digit", checks.digit],
                ] as const
              ).map(([key, done]) => (
                <li
                  key={key}
                  className={cn(
                    "inline-flex items-center gap-1",
                    done ? "text-success" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-1.5 rounded-full",
                      done ? "bg-success" : "bg-border",
                    )}
                    aria-hidden="true"
                  />
                  {t(`rules.${key}` as never)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Field label={t("confirm")} htmlFor="register-confirm" required error={err("confirm")}>
          <Input
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={values.confirm}
            onChange={(event) => set("confirm", event.target.value)}
          />
        </Field>

        <Field label={t("country")} htmlFor="register-country" required error={err("country")}>
          <select
            id="register-country"
            value={values.country}
            onChange={(event) => set("country", event.target.value)}
            className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {COUNTRIES.map((country) => (
              <option key={country.code} value={country.code}>
                {country.en}
              </option>
            ))}
          </select>
        </Field>

        <label className="flex items-start gap-2 font-sans text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={values.marketing}
            onChange={(event) => set("marketing", event.target.checked)}
            className="mt-0.5 size-4 accent-[var(--primary)]"
          />
          {t("marketing")}
        </label>

        <label className="flex items-start gap-2 font-sans text-sm">
          <input
            type="checkbox"
            checked={values.terms}
            onChange={(event) => set("terms", event.target.checked)}
            aria-invalid={Boolean(errors.terms) || undefined}
            aria-describedby={errors.terms ? "terms-error" : undefined}
            className="mt-0.5 size-4 accent-[var(--primary)]"
          />
          <span>{t("terms")}</span>
        </label>
        {errors.terms ? (
          <p id="terms-error" role="alert" className="font-sans text-xs text-destructive">
            {err("terms")}
          </p>
        ) : null}

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("creating") : t("submit")}
        </Button>
      </form>

      <p className="mt-5 font-sans text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-primary underline-offset-2 hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}
