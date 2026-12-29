import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DepartureCreateView } from "@/components/admin/departures/departure-create-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.departures" });
  return { title: t("create.title"), robots: { index: false } };
}

export default async function NewDeparturePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DepartureCreateView />;
}
