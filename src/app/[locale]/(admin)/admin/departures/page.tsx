import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeparturesListView } from "@/components/admin/departures/departures-list-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.departures" });
  return { title: t("title"), robots: { index: false } };
}

/** Departures list. Reads happen in the client view behind the hydration gate. */
export default async function AdminDeparturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DeparturesListView />;
}

