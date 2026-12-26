import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TripsView } from "@/components/account/trips-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("trips.title"), robots: { index: false } };
}

/**
 * Reads `?q=` from the top-bar search, so this page opts out of static
 * prerendering (L-027).
 */
export const instant = false;

export default async function AccountTripsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const raw = Array.isArray(query.q) ? query.q[0] : query.q;
  return <TripsView initialQuery={raw ?? ""} />;
}
