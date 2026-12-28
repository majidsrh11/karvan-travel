import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDatabase } from "@/lib/mock/db";
import { JournalEditorView } from "@/components/admin/ops-content";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.ops.journal" });
  return { title: t("title"), robots: { index: false } };
}

export function generateStaticParams() {
  const first = getDatabase().journal[0] ? { id: getDatabase().journal[0].id } : null;
  return first ? [first] : [];
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <JournalEditorView id={id} />;
}
