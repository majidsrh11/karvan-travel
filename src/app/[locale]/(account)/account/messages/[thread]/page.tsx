import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MessageThreadView } from "@/components/account/message-thread-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; thread: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("messages.title"), robots: { index: false } };
}

export function generateStaticParams() {
  return [{ thread: "trip-kyoto-2027" }];
}

export default async function AccountMessageThreadPage({
  params,
}: {
  params: Promise<{ locale: string; thread: string }>;
}) {
  const { locale, thread } = await params;
  setRequestLocale(locale);
  return <MessageThreadView slug={thread} />;
}
