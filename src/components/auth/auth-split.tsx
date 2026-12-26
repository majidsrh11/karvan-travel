import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Quote } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { KarvanImage } from "@/components/media/karvan-image";

/**
 * The split screen every auth page shares (brief §8.16): 55% photo with a
 * location chip and a traveller quote on the start side, the form panel on the
 * end side with "Back to site" at the top. Below `lg` the photo collapses to a
 * short band so the form stays above the fold.
 *
 * The brief is explicit that the six auth pages must **not** share one image, so
 * `photo` and `quote` are required props; each page passes its own pair.
 */
export async function AuthSplit({
  locale,
  photo,
  location,
  quote,
  attribution,
  children,
}: {
  locale: string;
  photo: string;
  location: string;
  quote: string;
  attribution: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "auth" });

  return (
    <div className="grid flex-1 lg:grid-cols-[55fr_45fr]">
      <div className="relative hidden min-h-[660px] overflow-hidden lg:block">
        <KarvanImage
          id={photo}
          locale={locale}
          fill
          priority
          sizes="(max-width: 1024px) 0px, 55vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklch,var(--night)_80%,transparent),transparent_62%)]"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-8 text-night-foreground">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-sans text-[11px] font-semibold backdrop-blur-sm">
            {location}
          </span>
          <blockquote className="mt-4 max-w-md">
            <Quote className="size-5 text-accent" aria-hidden="true" />
            <p className="mt-2 font-display text-2xl leading-snug">{quote}</p>
            <footer className="mt-2 font-sans text-xs text-night-foreground/75">
              {t("quoteLabel")} · {attribution}
            </footer>
          </blockquote>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6 lg:border-none">
          <Logo variant="full" size={26} />
          <Link
            href="/"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("backToSite")}
          </Link>
        </div>

        <main
          id="main"
          className="flex flex-1 items-start justify-center px-4 py-8 sm:px-6 lg:items-center"
        >
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
