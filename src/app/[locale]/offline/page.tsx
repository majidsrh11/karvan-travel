import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WifiOff, Map } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ReloadButton } from "@/components/system/reload-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "system.offline" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

/**
 * Offline (brief §8.17): the lighthouse illustration, the cached-itinerary link
 * and a retry that reloads the current URL.
 *
 * The illustration is drawn in SVG rather than fetched as an image, because an
 * offline page that needs a network request for its picture is a contradiction.
 * There is no service worker in the template yet (Phase 8), so the page is honest:
 * the itinerary link goes to the account area when that exists and to the tours
 * listing otherwise.
 */
export default async function OfflinePage({ params }: PageProps<"/[locale]/offline">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("system.offline");

  return (
    <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden bg-night px-4 py-20 text-center text-night-foreground">
      <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative w-full max-w-xl">
        {/* Lighthouse, drawn inline so it renders with no network at all. */}
        <svg
          role="img"
          aria-label={t("overline")}
          viewBox="0 0 160 160"
          className="mx-auto size-40"
          fill="none"
        >
          <circle cx="80" cy="80" r="76" fill="currentColor" opacity="0.06" />
          {/* beams */}
          <path d="M80 46 L14 18 L44 62 Z" fill="var(--accent)" opacity="0.28" />
          <path d="M80 46 L146 18 L116 62 Z" fill="var(--accent)" opacity="0.28" />
          {/* tower */}
          <path d="M66 118 L72 60 L88 60 L94 118 Z" fill="currentColor" opacity="0.9" />
          <rect x="68" y="50" width="24" height="12" rx="2" fill="var(--accent)" />
          <rect x="64" y="44" width="32" height="6" rx="3" fill="currentColor" opacity="0.9" />
          {/* base / waves */}
          <path d="M40 126 Q56 118 72 126 T104 126 T136 126" stroke="currentColor" strokeWidth="3" opacity="0.55" strokeLinecap="round" />
          <path d="M30 138 Q48 130 66 138 T102 138 T138 138" stroke="currentColor" strokeWidth="3" opacity="0.3" strokeLinecap="round" />
        </svg>

        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 font-sans text-xs font-semibold">
          <WifiOff className="size-3.5" aria-hidden="true" />
          {t("overline")}
        </p>
        <h1 className="mt-3 font-display text-4xl">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-md font-sans text-sm text-night-foreground/70">
          {t("lede")}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/account/trips"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <Map className="size-4" aria-hidden="true" />
            {t("cached")}
          </Link>
          <ReloadButton label={t("retry")} />
        </div>

        <p className="mx-auto mt-6 max-w-md font-sans text-[11px] text-night-foreground/50">
          {t("hint")}
        </p>
      </div>
    </div>
  );
}
