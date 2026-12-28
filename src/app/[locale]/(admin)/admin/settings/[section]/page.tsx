import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SettingsSectionView } from "@/components/admin/ops-reports-settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; section: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.ops.settings" });
  return { title: t("nav"), robots: { index: false } };
}

export function generateStaticParams() {
  return [{ section: "general" }];
}

export default async function Page({ params }: { params: Promise<{ locale: string; section: string }> }) {
  const { locale, section } = await params;
  setRequestLocale(locale);
  return <SettingsSectionView sectionKey={section} />;
}
