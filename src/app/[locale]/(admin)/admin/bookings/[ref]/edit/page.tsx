import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingEditView } from "@/components/admin/bookings/booking-edit-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}): Promise<Metadata> {
  const { locale, ref } = await params;
  const t = await getTranslations({ locale, namespace: "admin.bookings" });
  return { title: `${t("title")} — ${ref}`, robots: { index: false } };
}

export function generateStaticParams() {
  return [{ ref: "KRN-8H4T2Q" }];
}

export default async function AdminBookingEditPage({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BookingEditView />;
}
