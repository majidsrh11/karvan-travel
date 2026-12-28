import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CustomerNewView } from "@/components/admin/customers/customer-new-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.customers" });
  return { title: `${t("form.title")} — ${t("title")}`, robots: { index: false } };
}

export default async function AdminCustomerNewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CustomerNewView />;
}
