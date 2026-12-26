"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { errorsByField, loginSchema } from "@/lib/auth/validation";
import { useSession } from "@/lib/auth/session";

const SOCIAL = [
  { id: "google", label: "Google" },
  { id: "apple", label: "Apple" },
  { id: "facebook", label: "Facebook" },
] as const;

/**
 * Login (brief §8.16): email/password with show-hide, remember me, the three
 * social buttons, the magic-link route and the demo-credentials chip that
 * autofills. Validation is `loginSchema`, so the same rules the tests cover are
 * the ones on screen; the error copy is looked up by code, never inlined.
 */
export function LoginForm() {
  const t = useTranslations("auth");
  const te = useTranslations("forms.errors");
  const router = useRouter();

  const signIn = useSession((state) => state.signIn);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [reveal, setReveal] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password, remember });
    if (!parsed.success) {
      setErrors(errorsByField(parsed.error));
      return;
    }
    setErrors({});

    setBusy(true);
    const session = signIn(parsed.data.email, parsed.data.password);
    if (!session) {
      setBusy(false);
      setFormError(t("login.wrong"));
      return;
    }
    // Admin lands in the ops console, a traveler in their trips.
    router.push(session.role === "admin" ? "/admin" : session.onboarded ? "/account" : "/onboarding");
  }

  return (
    <div>
      <h1 className="font-display text-3xl">{t("login.title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("login.lede")}</p>

      <div className="mt-5 flex flex-col gap-2">
        {SOCIAL.map((provider) => (
          <button
            key={provider.id}
            type="button"
            onClick={() => setFormError(null)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-card font-sans text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {t("login.social", { provider: provider.label })}
          </button>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span className="font-sans text-xs text-muted-foreground">{t("or")}</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label={t("login.email")}
          htmlFor="login-email"
          required
          error={errors.email ? te(errors.email as never) : undefined}
        >
          <Input
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>

        <div className="relative">
          <Field
            label={t("login.password")}
            htmlFor="login-password"
            required
            error={errors.password ? te(errors.password as never) : undefined}
          >
            <Input
              type={reveal ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              className="pe-12"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <button
            type="button"
            onClick={() => setReveal(!reveal)}
            aria-label={reveal ? t("hidePassword") : t("showPassword")}
            aria-pressed={reveal}
            className="absolute end-1 top-[26px] inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {reveal ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-sm">
          <label className="inline-flex items-center gap-2 text-muted-foreground">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            {t("login.remember")}
          </label>
          <Link
            href="/forgot-password"
            className="font-semibold text-primary underline-offset-2 hover:underline"
          >
            {t("login.forgot")}
          </Link>
        </div>

        {formError ? (
          <p role="alert" className="rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 px-3 py-2 font-sans text-sm text-destructive">
            {formError}
          </p>
        ) : null}

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("login.signingIn") : t("login.submit")}
        </Button>
      </form>

      <Link
        href="/magic-link"
        className="mt-3 inline-flex items-center gap-2 font-sans text-sm font-semibold text-foreground underline-offset-2 hover:underline"
      >
        <Mail className="size-4" aria-hidden="true" />
        {t("login.magicLink")}
      </Link>

      <DemoChip onFill={(demo) => {
        setEmail(demo.email);
        setPassword(demo.password);
        setErrors({});
        setFormError(null);
      }} />

      <p className="mt-5 font-sans text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link href="/register" className="font-semibold text-primary underline-offset-2 hover:underline">
          {t("login.createAccount")}
        </Link>
      </p>
    </div>
  );
}

/**
 * The demo-credentials chip the brief asks for. Two buttons, not one dropdown:
 * the traveler and the admin land in different areas, and the label should say
 * which is which before it is clicked.
 */
function DemoChip({
  onFill,
}: {
  onFill: (demo: { email: string; password: string }) => void;
}) {
  const t = useTranslations("auth");
  const traveller = useSession();

  return (
    <div className="mt-5 rounded-[var(--radius-card)] border border-dashed border-border bg-muted/40 p-3">
      <p className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold">
        <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
        {t("demoTitle")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <DemoButton
          label={t("demoTraveler")}
          email="sara.ahmadi@example.com"
          password="karvan-demo-2027"
          onFill={onFill}
          used={traveller.session?.role === "traveler"}
        />
        <DemoButton
          label={t("demoAdmin")}
          email="daniel@karvanjourneys.example"
          password="karvan-demo-2027"
          onFill={onFill}
          used={traveller.session?.role === "admin"}
        />
      </div>
      <p className="mt-2 font-sans text-[11px] text-muted-foreground">{t("demoHint")}</p>
    </div>
  );
}

function DemoButton({
  label,
  email,
  password,
  onFill,
  used,
}: {
  label: string;
  email: string;
  password: string;
  onFill: (demo: { email: string; password: string }) => void;
  used: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onFill({ email, password })}
      aria-pressed={used}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 font-sans text-xs font-semibold hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
    >
      {label}
      <span className="font-mono text-[10px] text-muted-foreground">{email.split("@")[0]}</span>
    </button>
  );
}
