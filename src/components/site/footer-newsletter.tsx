"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/**
 * Newsletter form (brief §7.5, part 2): inline email, interest chips, a
 * double-opt-in success message and a privacy note. Nothing is sent — the
 * template's mock layer will post it in Phase 4 when the contact route exists.
 */
export function NewsletterForm() {
  const t = useTranslations("footer");
  const [email, setEmail] = React.useState("");
  const [interests, setInterests] = React.useState<string[]>(["inspiration"]);
  const [done, setDone] = React.useState(false);

  const keys = ["deals", "inspiration", "newTours"] as const;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setDone(true);
        setEmail("");
      }}
      className="w-full max-w-md"
    >
      <div className="flex gap-2">
        <label htmlFor="footer-newsletter" className="sr-only">
          {t("newsletterPlaceholder")}
        </label>
        <input
          id="footer-newsletter"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("newsletterPlaceholder")}
          className="h-11 flex-1 rounded-[var(--radius-control)] border border-white/20 bg-white/5 px-3 font-sans text-sm text-night-foreground placeholder:text-night-foreground/40 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
        <button
          type="submit"
          className="h-11 rounded-[var(--radius-control)] bg-accent px-4 font-sans text-sm font-semibold text-accent-foreground hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {t("newsletterSubmit")}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {keys.map((key) => {
          const active = interests.includes(key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setInterests((previous) =>
                  previous.includes(key)
                    ? previous.filter((value) => value !== key)
                    : [...previous, key],
                )
              }
              className={cn(
                "rounded-full border px-2.5 py-0.5 font-sans text-xs transition-colors",
                active
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-white/20 text-night-foreground/65 hover:border-white/40",
              )}
            >
              {t(`interests.${key}` as never)}
            </button>
          );
        })}
      </div>

      <p
        className="mt-2 text-[11px] text-night-foreground/45"
        role="status"
        aria-live="polite"
      >
        {done ? t("newsletterSuccess") : t("newsletterPrivacy")}
      </p>
    </form>
  );
}
