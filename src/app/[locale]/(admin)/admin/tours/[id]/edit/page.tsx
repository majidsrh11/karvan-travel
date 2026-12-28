import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TourBuilderView from "@/components/admin/tours/tour-builder-view";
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
  const first = getDatabase().tours[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminTourEditPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TourBuilderView mode="edit" />;
}
