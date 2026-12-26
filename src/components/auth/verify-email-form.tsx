"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { errorsByField, verifyEmailSchema } from "@/lib/auth/validation";

/** Seconds the resend button stays disabled after a send. */
const RESEND_COOLDOWN = 30;

/**
 * Verify email (brief §8.16): one six-digit code, a resend with a real cooldown
 * timer, "open your mail app" and a skip link. The cooldown is driven from a
 * `setInterval` that only exists in an effect, so it never runs during prerender.
 */
export function VerifyEmailForm({ email }: { email: string }) {
  const t = useTranslations("auth.verify");
  const te = useTranslations("forms.errors");

  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [busy, setBusy] = React.useState(false);
  const [verified, setVerified] = React.useState(false);
  const [resent, setResent] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = verifyEmailSchema.safeParse({ code });
    if (!parsed.success) {
      setError(errorsByField(parsed.error).code);
      return;
    }
    setError(undefined);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setVerified(true);
    }, 400);
  }

  function resend() {
    setResent(true);
    setCooldown(RESEND_COOLDOWN);
    window.setTimeout(() => setResent(false), 2500);
  }

  if (verified) {
    return (
      <div>
        <h1 className="font-display text-3xl">{t("title")}</h1>
        <p role="status" className="mt-3 font-sans text-sm text-muted-foreground">
          {t("resent")}
        </p>
        <Link
          href="/onboarding"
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
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">
        {t("lede", { email: email || "—" })}
      </p>

      <form noValidate onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field
          label={t("code")}
          htmlFor="verify-code"
          required
          error={error ? te(error as never) : undefined}
        >
          <Input
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="text-center font-mono text-lg tracking-[0.4em]"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/gu, "").slice(0, 6))}
          />
        </Field>

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("verifying") : t("submit")}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-3 font-sans text-sm">
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          className="font-semibold text-primary underline-offset-2 hover:underline disabled:text-muted-foreground disabled:no-underline"
        >
          {cooldown > 0 ? t("resendIn", { time: `${cooldown}s` }) : t("resend")}
        </button>
        <a
          href="mailto:"
          className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Mail className="size-3.5" aria-hidden="true" />
          {t("openMail")}
        </a>
      </div>

      {resent ? (
        <p role="status" className="mt-2 font-sans text-xs text-success">
          {t("resent")}
        </p>
      ) : null}

      <Link
        href="/"
        className="mt-5 inline-block font-sans text-sm text-muted-foreground underline-offset-2 hover:underline"
      >
        {t("skip")}
      </Link>
    </div>
  );
}
