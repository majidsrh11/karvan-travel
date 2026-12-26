"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { useRouter } from "@/i18n/navigation";

/**
 * The search box on the 404 page (brief §8.17): typing a query and pressing
 * Enter lands on the real tours listing with `?q=`, so the 404 is a doorway and
 * not a dead end. Same route the listing already filters (L-035).
 */
export function SystemSearch({ initial = "" }: { initial?: string }) {
  const t = useTranslations("system.notFound");
  const router = useRouter();
  const locale = useLocale();
  const [query, setQuery] = React.useState(initial);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = query.trim();
        router.push(trimmed ? `/tours?q=${encodeURIComponent(trimmed)}` : "/tours");
      }}
      className="mt-6 flex w-full max-w-md gap-2"
    >
      <label htmlFor="notfound-search" className="sr-only">
        {t("search")}
      </label>
      <input
        id="notfound-search"
        type="search"
        dir={locale === "fa" ? "rtl" : "ltr"}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("search")}
        className="h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      />
      <button
        type="submit"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <Search className="size-4" aria-hidden="true" />
        {t("searchCta")}
      </button>
    </form>
  );
}
