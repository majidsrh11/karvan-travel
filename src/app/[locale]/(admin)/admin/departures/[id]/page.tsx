import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DepartureDetailView } from "@/components/admin/departures/departure-detail-view";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "admin.departures" });
  return { title: `${t("title")} — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  // Cache Components needs at least one path. Departure ids carry the seeded
  // start date, so the first seeded departure is the only stable example; the
  // client resolves any other id from the seed (L-026).
  const first = getDatabase().departures[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminDepartureDetailPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DepartureDetailView />;
}
