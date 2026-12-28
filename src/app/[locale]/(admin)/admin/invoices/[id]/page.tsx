import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InvoiceDetailView } from "@/components/admin/finance/invoice-detail-view";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "admin.invoices" });
  return { title: `${t("title")} — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().invoices[0];
  return first ? [{ id: first.id }] : [];
}

export default async function AdminInvoiceDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <InvoiceDetailView id={id} />;
}
