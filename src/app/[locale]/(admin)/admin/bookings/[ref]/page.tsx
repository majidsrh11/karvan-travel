import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingDetailView } from "@/components/admin/bookings/booking-detail-view";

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
  // Cache Components needs at least one path; the seeded demo reference is a
  // real booking. References created in the wizard resolve on the client (L-026).
  return [{ ref: "KRN-8H4T2Q" }];
}

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BookingDetailView />;
}
