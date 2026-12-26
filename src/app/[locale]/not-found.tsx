"use client";

import { useLocale, useTranslations } from "next-intl";
import { Home } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { SystemSearch } from "@/components/system/system-search";

/**
 * 404 for the localized tree (brief §8.17): a huge serif 404, the "This road
 * leads nowhere — yet" line, the search box and destination chips that lead to
 * real destination pages, plus the home button.
 *
 * A client component so it can use next-intl's `useTranslations` (the root layout
 * provides the provider and the whole message bundle), and so it renders even
 * when the route that failed never reached its own server component. The
 * destination list is static because a 404 must not depend on a data fetch that
 * might be the thing that failed.
 */
const POPULAR = [
  { slug: "kyoto", en: "Kyoto", fa: "کیوتو" },
  { slug: "bali", en: "Bali", fa: "بالی" },
  { slug: "maldives", en: "Maldives", fa: "مالدیو" },
  { slug: "jaipur", en: "Jaipur", fa: "جیپور" },
  { slug: "kerala", en: "Kerala", fa: "کرالا" },
  { slug: "santorini", en: "Santorini", fa: "سانتورینی" },
] as const;

export default function LocaleNotFound() {
  const t = useTranslations("system.notFound");
  const locale = useLocale();
  const fa = locale === "fa";

  return (
    <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
      <div className="topo pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--accent)_18%,transparent),transparent_60%)]"
        aria-hidden="true"
      />

      <div className="relative">
        <p
          className="font-display text-[clamp(6rem,22vw,14rem)] leading-none text-primary/90 tabular"
          aria-hidden="true"
        >
          404
        </p>
        <p className="text-overline text-muted-foreground">{t("overline")}</p>
        <h1 className="mt-2 max-w-2xl font-display text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-lg font-sans text-sm text-muted-foreground">{t("lede")}</p>

        <div className="flex justify-center">
          <SystemSearch />
        </div>

        <div className="mt-8">
          <p className="font-sans text-xs font-semibold text-muted-foreground">{t("popular")}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {POPULAR.map((item) => (
              <Link
                key={item.slug}
                href={`/destinations/${item.slug}`}
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-card px-3 font-sans text-xs font-semibold text-foreground hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {fa ? item.fa : item.en}
              </Link>
            ))}
          </div>
        </div>

        <Link
          href="/"
          className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <Home className="size-4" aria-hidden="true" />
          {t("home")}
        </Link>
      </div>
    </div>
  );
}
