"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { errorsByField, passwordChecks, passwordStrength, resetPasswordSchema } from "@/lib/auth/validation";
import { cn } from "@/lib/cn";

/**
 * Reset password (brief §8.16). The token comes from the link (`?token=`); the
 * demo accepts any token of eight characters or more, but the shape is still
 * validated, so a truncated link shows the "invalid link" state rather than a
 * form that pretends to work.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth.reset");
  const tr = useTranslations("auth.register");
  const te = useTranslations("forms.errors");

  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const checks = passwordChecks(password);
  const strength = passwordStrength(password);
  const invalidToken = token.length < 8;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ token, password, confirm });
    if (!parsed.success) {
      setErrors(errorsByField(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setDone(true);
    }, 400);
  }

  if (invalidToken) {
    return (
      <div>
        <h1 className="font-display text-3xl">{t("title")}</h1>
        <p role="alert" className="mt-3 font-sans text-sm text-destructive">
          {t("invalid")}
        </p>
        <Link
          href="/forgot-password"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {t("requestNew")}
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div>
        <h1 className="font-display text-3xl">{t("title")}</h1>
        <p role="status" className="mt-3 font-sans text-sm text-muted-foreground">
          {t("done")}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {t("submit")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl">{t("title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <form noValidate onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field
          label={t("password")}
          htmlFor="reset-password"
          required
          error={errors.password ? te(errors.password as never) : undefined}
        >
          <Input
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>

        <div className="-mt-2 flex items-center gap-2" aria-live="polite">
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
          <span className="font-sans text-[11px] font-semibold">
            {tr(`strength.${strength}` as never)}
          </span>
        </div>

        <ul className="flex flex-wrap gap-x-3 gap-y-1 font-sans text-[11px]">
          {(
            [
              ["length", checks.length],
              ["letter", checks.letter],
              ["digit", checks.digit],
            ] as const
          ).map(([key, ok]) => (
            <li key={key} className={cn(ok ? "text-success" : "text-muted-foreground")}>
              {tr(`rules.${key}` as never)}
            </li>
          ))}
        </ul>

        <Field
          label={t("confirm")}
          htmlFor="reset-confirm"
          required
          error={errors.confirm ? te(errors.confirm as never) : undefined}
        >
          <Input
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        </Field>

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("saving") : t("submit")}
        </Button>
      </form>
    </div>
  );
}
