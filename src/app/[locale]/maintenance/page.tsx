import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CountdownNotify } from "@/components/system/countdown-notify";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "system.maintenance" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

/**
 * A fixed target date, not `Date.now()` arithmetic in render (L-021): the
 * countdown is computed against a constant so the prerendered HTML and the client
 * agree, and a demo visit always sees a date in the future.
 */
const TARGET_ISO = "2027-01-15";

/** Maintenance (brief §8.17): illustration, countdown and an email notify form. */
export default async function MaintenancePage({ params }: PageProps<"/[locale]/maintenance">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("system.maintenance");

  return (
    <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
      <div className="topo pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />

      <div className="relative w-full max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-sans text-xs font-semibold text-muted-foreground">
          {t("overline")}
        </span>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-lg font-sans text-sm text-muted-foreground">{t("lede")}</p>

        <p className="mt-6 font-sans text-sm font-semibold">{t("backAt", { time: TARGET_ISO })}</p>

        <div className="mt-4">
          <CountdownNotify targetISO={TARGET_ISO} variant="maintenance" />
        </div>

        <p className="mt-6 font-sans text-xs text-muted-foreground">{t("support")}</p>
      </div>
    </div>
  );
}
