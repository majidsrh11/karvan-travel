"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { errorsByField, twoFactorSchema } from "@/lib/auth/validation";
import { useSession } from "@/lib/auth/session";

const OTP_LENGTH = 6;

/**
 * Two-factor (brief §8.16): six separate digit boxes with paste support and
 * auto-submit when the last digit lands, a recovery-code mode and the "trust this
 * device" checkbox. Each box is a real input with its own label so a screen
 * reader and a paste event both behave; the arrow keys move between them.
 */
export function TwoFactorForm() {
  const t = useTranslations("auth.twoFactor");
  const te = useTranslations("forms.errors");
  const router = useRouter();
  const trustDevice = useSession((state) => state.trustDevice);

  const [digits, setDigits] = React.useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [mode, setMode] = React.useState<"app" | "recovery">("app");
  const [recovery, setRecovery] = React.useState("");
  const [trust, setTrust] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();
  const [busy, setBusy] = React.useState(false);
  const inputs = React.useRef<Array<HTMLInputElement | null>>([]);

  const code = mode === "app" ? digits.join("") : recovery;

  const submit = React.useCallback(
    (value: string) => {
      const parsed = twoFactorSchema.safeParse({ code: value, trustDevice: trust });
      if (!parsed.success) {
        setError(errorsByField(parsed.error).code);
        return;
      }
      setError(undefined);
      setBusy(true);
      if (trust) trustDevice();
      window.setTimeout(() => {
        setBusy(false);
        router.push("/account");
      }, 450);
    },
    [router, trust, trustDevice],
  );

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/gu, "");
    if (!clean) return;
    const next = [...digits];
    // Typing a whole code into one box fills the rest.
    if (clean.length > 1) {
      clean
        .slice(0, OTP_LENGTH)
        .split("")
        .forEach((char, offset) => {
          if (index + offset < OTP_LENGTH) next[index + offset] = char;
        });
      setDigits(next);
      const target = Math.min(OTP_LENGTH - 1, index + clean.length - 1);
      inputs.current[target]?.focus();
      if (next.every(Boolean)) submit(next.join(""));
      return;
    }
    next[index] = clean;
    setDigits(next);
    if (value && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
    if (next.every(Boolean)) submit(next.join(""));
  }

  function onPaste(value: string) {
    const clean = value.replace(/\D/gu, "").slice(0, OTP_LENGTH);
    if (!clean) return;
    const next = Array(OTP_LENGTH).fill("");
    clean.split("").forEach((char, offset) => {
      next[offset] = char;
    });
    setDigits(next);
    inputs.current[Math.min(OTP_LENGTH - 1, clean.length - 1)]?.focus();
    if (clean.length === OTP_LENGTH) submit(clean);
  }

  return (
    <div>
      <h1 className="font-display text-3xl">{t("title")}</h1>
      <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit(code);
        }}
        className="mt-5 flex flex-col gap-4"
      >
        {mode === "app" ? (
          <fieldset>
            <legend className="font-sans text-sm font-medium">{t("code")}</legend>
            <div className="mt-2 flex gap-2" role="group" aria-label={t("code")}>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(node) => {
                    inputs.current[index] = node;
                  }}
                  aria-label={`${t("code")} ${index + 1}`}
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={OTP_LENGTH}
                  value={digit}
                  onChange={(event) => setDigit(index, event.target.value)}
                  onPaste={(event) => {
                    event.preventDefault();
                    onPaste(event.clipboardData.getData("text"));
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !digits[index] && index > 0) {
                      inputs.current[index - 1]?.focus();
                    }
                  }}
                  aria-invalid={Boolean(error) || undefined}
                  className="h-12 w-full min-w-0 rounded-[var(--radius-control)] border border-input bg-card text-center font-mono text-lg text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] aria-[invalid=true]:border-destructive"
                />
              ))}
            </div>
            <p className="mt-1.5 font-sans text-[11px] text-muted-foreground">{t("pasteHint")}</p>
          </fieldset>
        ) : (
          <Field
            label={t("recovery")}
            htmlFor="twofactor-recovery"
            hint={t("recoveryHint")}
            error={error ? te(error as never) : undefined}
          >
            <Input
              dir="ltr"
              className="font-mono uppercase"
              value={recovery}
              onChange={(event) => setRecovery(event.target.value)}
            />
          </Field>
        )}

        {mode === "app" && error ? (
          <p role="alert" className="font-sans text-xs text-destructive">
            {te(error as never)}
          </p>
        ) : null}

        <label className="inline-flex items-center gap-2 font-sans text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={trust}
            onChange={(event) => setTrust(event.target.checked)}
            className="size-4 accent-[var(--primary)]"
          />
          {t("trust")}
        </label>

        <Button type="submit" size="lg" loading={busy}>
          {busy ? t("verifying") : t("submit")}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "app" ? "recovery" : "app");
          setError(undefined);
        }}
        className="mt-4 font-sans text-sm font-semibold text-primary underline-offset-2 hover:underline"
      >
        {mode === "app" ? t("useRecovery") : t("useApp")}
      </button>
    </div>
  );
}
