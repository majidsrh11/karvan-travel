import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CountdownNotify } from "@/components/system/countdown-notify";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "system.comingSoon" });
  return { title: t("title"), description: t("lede") };
}

/** Fixed target so prerender and client agree (L-021). */
const TARGET_ISO = "2027-03-01";

/** Coming soon (brief §8.17): launch countdown and newsletter-style notify form. */
export default async function ComingSoonPage({ params }: PageProps<"/[locale]/coming-soon">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("system.comingSoon");

  return (
    <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_62%)]"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-sans text-xs font-semibold text-primary">
          {t("overline")}
        </span>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-lg font-sans text-sm text-muted-foreground">{t("lede")}</p>

        <div className="mt-8">
          <CountdownNotify targetISO={TARGET_ISO} variant="comingSoon" />
        </div>
      </div>
    </div>
  );
}
