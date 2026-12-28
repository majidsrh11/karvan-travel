import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TourOverviewView } from "@/components/admin/tours/tour-overview-view";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "admin.tours" });
  return { title: `${t("title")} — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  // Cache Components needs at least one path; the first seeded tour is the
  // stable example and the client resolves any other id (L-026).
  const first = getDatabase().tours[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminTourOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TourOverviewView />;
}
