import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDatabase } from "@/lib/mock/db";
import { SupportDetailView } from "@/components/admin/ops-support";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; ticket: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.ops.support" });
  return { title: t("title"), robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().threads[0] ? { ticket: getDatabase().threads[0].id } : null;
  return first ? [first] : [];
}

export default async function Page({ params }: { params: Promise<{ locale: string; ticket: string }> }) {
  const { locale, ticket } = await params;
  setRequestLocale(locale);
  return <SupportDetailView id={ticket} />;
}
