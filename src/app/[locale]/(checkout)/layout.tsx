import { getTranslations, setRequestLocale } from "next-intl/server";
import { Lock, LifeBuoy } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { RouteProgress, OfflineBanner } from "@/components/site/route-progress";
import { ToastProvider } from "@/components/site/toast-provider";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<{ title: string }> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title") };
}

/**
 * Focused checkout shell (brief §8.15): logo, secure badge, help link — and
 * deliberately **no site header, no footer, no concierge, no demo navigator**, so
 * nothing competes with the four steps.
 *
 * The layout reads `params` and translations, so it must call `setRequestLocale`
 * first; a layout that reads runtime data without it blocks prerendering for
 * every page beneath it (L-020).
 */
export default async function CheckoutLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");

  return (
    <div className="flex min-h-full flex-col bg-background">
      <RouteProgress />

      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="shrink-0" aria-label={t("back")}>
            <Logo variant="full" size={28} />
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 font-sans text-xs text-muted-foreground sm:inline-flex">
              <Lock className="size-3.5" aria-hidden="true" />
              {t("secure")}
            </span>
            <Link
              href="/contact"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <LifeBuoy className="size-3.5" aria-hidden="true" />
              {t("help")}
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border py-5">
        <p className="mx-auto w-full max-w-[1100px] px-4 font-sans text-[11px] text-muted-foreground sm:px-6">
          {t("payment.trust")}
        </p>
      </footer>

      <OfflineBanner />
      <ToastProvider />
    </div>
  );
}
