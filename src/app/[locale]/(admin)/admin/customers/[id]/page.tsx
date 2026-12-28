import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CustomerDetailView } from "@/components/admin/customers/customer-detail-view";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "admin.customers" });
  return { title: `${t("title")} — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().customers[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <CustomerDetailView id={id} />;
}
