import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RouteProgress, OfflineBanner } from "@/components/site/route-progress";
import { ToastProvider } from "@/components/site/toast-provider";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<{ title: string }> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.login" });
  return { title: t("title") };
}

/**
 * Auth group shell (brief §8.16). Deliberately thin: it mounts the progress bar,
 * the offline banner and the toaster, and nothing visual. The split screen lives
 * in `<AuthSplit>` so each page can pass **its own** photo, location chip and
 * quote — the brief forbids six auth pages sharing one image.
 */
export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <RouteProgress />
      {children}
      <OfflineBanner />
      <ToastProvider />
    </div>
  );
}
