"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw, LifeBuoy } from "lucide-react";
import { Link } from "@/i18n/navigation";

/**
 * Stable, human-shareable id for an error. `error.digest` is what Next already
 * passes to the server logs, so we prefer it; otherwise a small hash of the
 * message is deterministic across the server render and the client, which is why
 * it is safe to compute during render (no `Math.random()`, no `Date.now()` —
 * L-022 — and no setState in an effect).
 */
function referenceFor(error: Error & { digest?: string }): string {
  if (error.digest) return error.digest;
  let hash = 0x811c9dc5;
  for (let index = 0; index < error.message.length; index += 1) {
    hash ^= error.message.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `ERR-${hash.toString(36).toUpperCase().slice(0, 6).padStart(6, "0")}`;
}

/**
 * 500 boundary (brief §8.17): a friendly message, a retry, a link to support and
 * the error id in mono that a visitor can quote.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("system.error");
  const router = useRouter();
  const reference = referenceFor(error);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1.5 font-sans text-xs font-semibold text-destructive">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        {t("overline")}
      </span>

      <h1 className="mt-5 font-display text-4xl sm:text-5xl">{t("title")}</h1>
      <p className="mt-3 max-w-md font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {t("retry")}
        </button>
        <Link
          href="/help"
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <LifeBuoy className="size-4" aria-hidden="true" />
          {t("status")}
        </Link>
      </div>

      <p className="mt-6 font-sans text-xs text-muted-foreground">
        {t("id")}:{" "}
        <code className="font-mono text-foreground" dir="ltr">
          {reference}
        </code>
      </p>

      <button
        type="button"
        onClick={() => router.push("/")}
        className="mt-5 font-sans text-sm font-semibold text-primary underline-offset-2 hover:underline"
      >
        {t("home")}
      </button>
    </div>
  );
}
