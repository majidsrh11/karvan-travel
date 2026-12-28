import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TourBuilderView from "@/components/admin/tours/tour-builder-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.tours" });
  return { title: `${t("title")} — ${t("wizard.title")}`, robots: { index: false } };
}

export default async function AdminTourNewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TourBuilderView mode="new" />;
}
