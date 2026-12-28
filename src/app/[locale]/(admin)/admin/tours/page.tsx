import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ToursListView } from "@/components/admin/tours/tours-list-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.tours" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AdminToursPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ToursListView />;
}
