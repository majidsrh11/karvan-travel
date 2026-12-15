"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";

/**
 * Switches the locale while keeping the current pathname **and query string**.
 * `usePathname` from next-intl returns the path without the locale prefix.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("common");

  function switchTo(next: Locale) {
    if (next === locale) return;
    const search = window.location.search;
    router.replace(`${pathname}${search}`, { locale: next });
  }

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={
        className ??
        "inline-flex items-center rounded-full border border-border bg-card p-0.5"
      }
    >
      {locales.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => switchTo(code)}
          aria-pressed={code === locale}
          lang={code}
          className={[
            "inline-flex h-8 items-center rounded-full px-3 font-sans text-xs font-semibold uppercase",
            "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            code === locale
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          ].join(" ")}
        >
          {t(code === "en" ? "english" : "persian")}
        </button>
      ))}
    </div>
  );
}
