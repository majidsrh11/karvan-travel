import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DestinationDetailView } from "@/components/admin/catalog/destination-detail-view";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "admin.destinations" });
  return { title: `${t("title")} — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().destinations[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminDestinationDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <DestinationDetailView id={id} />;
}