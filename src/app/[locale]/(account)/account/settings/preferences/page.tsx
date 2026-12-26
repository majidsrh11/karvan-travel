import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PreferencesView } from "@/components/account/settings-views";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("settings.tabPreferences"), robots: { index: false } };
}

export default async function AccountPreferencesSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PreferencesView />;
}
