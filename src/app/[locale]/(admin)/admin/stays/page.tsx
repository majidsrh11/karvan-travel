import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StaysListView } from "@/components/admin/catalog/stays-list-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.stays" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AdminStaysPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StaysListView />;
}