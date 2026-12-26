"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
}

const nowSnapshot = () => Date.now();
/** Constant server snapshot so prerender stays deterministic (L-021). */
const serverSnapshot = () => 0;

function splitDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * Countdown + notify form shared by `/maintenance` and `/coming-soon`
 * (brief §8.17). The target date arrives as an ISO string from the server page
 * (computed from a fixed seed date, never `Date.now()` in render — L-021); the
 * clock ticks through `useSyncExternalStore`, whose server snapshot is constant,
 * and the hook sits unconditionally at the top of the component.
 */
export function CountdownNotify({
  targetISO,
  variant,
}: {
  targetISO: string;
  variant: "maintenance" | "comingSoon";
}) {
  const t = useTranslations(`system.${variant}` as never);
  const locale = useLocale();
  const fa = locale === "fa";

  const now = React.useSyncExternalStore(subscribe, nowSnapshot, serverSnapshot);
  const target = Date.parse(`${targetISO}T00:00:00Z`);
  const remainingMs = now === 0 ? null : Math.max(0, target - now);
  const parts = remainingMs === null ? null : splitDuration(remainingMs);

  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      setError(fa ? "ایمیل معتبر نیست." : "Enter a valid email address.");
      return;
    }
    setError(null);
    setSent(true);
  }

  return (
    <div className="w-full">
      {parts ? (
        <dl className="mx-auto grid max-w-md grid-cols-4 gap-2">
          {(
            [
              ["days", parts.days],
              ["hours", parts.hours],
              ["minutes", parts.minutes],
              ["seconds", parts.seconds],
            ] as const
          ).map(([key, value]) => (
            <div
              key={key}
              className="rounded-[var(--radius-card)] border border-border bg-card px-2 py-3 text-center"
            >
              <dd className="font-display text-2xl tabular sm:text-3xl">
                {String(value).padStart(2, "0")}
              </dd>
              <dt className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                {t(`countdown.${key}` as never)}
              </dt>
            </div>
          ))}
        </dl>
      ) : null}

      <form
        noValidate
        onSubmit={submit}
        className="mx-auto mt-6 flex w-full max-w-md flex-col gap-2 sm:flex-row"
      >
        <label htmlFor={`notify-${variant}`} className="sr-only">
          {t("notify")}
        </label>
        <input
          id={`notify-${variant}`}
          type="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("notifyPlaceholder")}
          className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {sent ? <Check className="size-4" aria-hidden="true" /> : null}
          {t("notify")}
        </button>
      </form>

      {error ? (
        <p role="alert" className="mt-2 text-center font-sans text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {sent ? (
        <p role="status" className="mt-2 text-center font-sans text-xs text-success">
          {t("notified")}
        </p>
      ) : null}
    </div>
  );
}
