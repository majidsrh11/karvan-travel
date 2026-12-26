import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TripDetailView } from "@/components/account/trip-detail-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}): Promise<Metadata> {
  const { locale, ref } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: `${t("trips.title")} · ${ref}`, robots: { index: false } };
}

export function generateStaticParams() {
  // Cache Components needs at least one path (L-026); every other reference
  // resolves on the client from the persisted booking overlay (L-040/L-042).
  return [{ ref: "KRN-8H4T2Q" }];
}

export default async function AccountTripDetailPage({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}) {
  const { locale, ref } = await params;
  setRequestLocale(locale);
  return <TripDetailView reference={ref} />;
}
