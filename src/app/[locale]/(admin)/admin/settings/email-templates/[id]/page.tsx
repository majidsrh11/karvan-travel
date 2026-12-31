import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EmailTemplateEditor } from "@/components/admin/email-template-editor";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return { title: `Email template — ${decodeURIComponent(id)}`, robots: { index: false } };
}

export function generateStaticParams() {
  return [
    { id: "booking-confirmation" },
    { id: "payment-receipt" },
    { id: "refund-notice" },
    { id: "proposal" },
  ];
}

export default async function EmailTemplateEditorPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <EmailTemplateEditor templateId={id} />;
}
