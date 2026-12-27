import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeparturesCalendarView } from "@/components/admin/departures/departures-calendar-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.departures" });
  return { title: `${t("title")} — ${t("nav.calendar")}`, robots: { index: false } };
}

export default async function AdminDeparturesCalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DeparturesCalendarView />;
}

