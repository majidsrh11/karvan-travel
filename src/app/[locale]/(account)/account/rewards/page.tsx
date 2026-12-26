import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RewardsView } from "@/components/account/rewards-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("rewards.title"), robots: { index: false } };
}

export default async function AccountRewardsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RewardsView />;
}
