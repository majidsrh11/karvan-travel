import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDatabase } from "@/lib/mock/db";
import { SupplierDetailView } from "@/components/admin/ops-partners";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.ops.suppliers" });
  return { title: t("title"), robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().suppliers[0] ? { id: getDatabase().suppliers[0].id } : null;
  return first ? [first] : [];
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <SupplierDetailView id={id} />;
}
