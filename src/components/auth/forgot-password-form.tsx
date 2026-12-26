"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { errorsByField, forgotPasswordSchema } from "@/lib/auth/validation";

/**
 * Forgot password (brief §8.16). One field, one message; the confirmation
 * deliberately does not reveal whether the address exists — the copy says "if an
 * account exists", which is the only honest answer a template can give.
 */
export function ForgotPasswordForm() {
  const t = useTranslations("auth.forgot");
  const te = useTranslations("forms.errors");

  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(errorsByField(parsed.error).email);
      return;
    }
    setError(undefined);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setSent(true);
    }, 400);
  }

  if (sent) {
    return (
      <div>
        <h1 className="font-display text-3xl">{t("title")}</h1>
        <p role="status" className="mt-3 font-sans text-sm text-muted-foreground">
          {t("sent", { email })}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <a
            href="mailto:"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <Mail className="size-4" aria-hidden="true" />
            {t("openMail")}
          </a>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted"
          >
            {t("backToLogin")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl">{t("title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <form noValidate onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field
          label={te("emailRequired").length > 0 ? "Email" : "Email"}
          htmlFor="forgot-email"
          required
          error={error ? te(error as never) : undefined}
        >
          <Input
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("sending") : t("submit")}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-5 inline-block font-sans text-sm font-semibold text-primary underline-offset-2 hover:underline"
      >
        {t("backToLogin")}
      </Link>
    </div>
  );
}
