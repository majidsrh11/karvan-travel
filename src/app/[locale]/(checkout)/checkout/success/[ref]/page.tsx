import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";
import { SuccessView } from "@/components/checkout/success-view";
import { SuccessClient } from "@/components/checkout/success-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; ref: string }>;
}): Promise<Metadata> {
  const { locale, ref } = await params;
  const t = await getTranslations({ locale, namespace: "checkout.success" });
  return { title: `${t("title")} · ${ref}`, robots: { index: false } };
}

export function generateStaticParams() {
  // Cache Components needs at least one path; the seeded demo reference is a
  // real booking, and every other reference resolves on the client (L-026).
  return [{ ref: "KRN-8H4T2Q" }];
}

/**
 * Checkout success (brief §8.15): boarding-pass confirmation with a code,
 * reference in mono, next-steps checklist, calendar and document downloads, and
 * the guest account prompt.
 *
 * The server only knows seeded bookings. A booking created in `/checkout` lives
 * in the browser's persisted overlay (L-040), so when the server lookup misses,
 * `SuccessClient` resolves the reference in the browser and shows 404 only if
 * the booking really does not exist.
 */
export default async function CheckoutSuccessPage({
  params,
}: PageProps<"/[locale]/checkout/success/[ref]">) {
  const { locale, ref } = await params;
  setRequestLocale(locale);

  const booking = await api.bookings.byRef(ref);
  const tour = booking ? await api.tours.byId(booking.tourId) : null;

  if (!booking || !tour) {
    return <SuccessClient reference={ref} />;
  }

  const departures = await api.tours.departures(tour.id);
  const departure = departures.find((item) => item.id === booking.departureId) ?? null;
  const customer = getDatabase().customers.find((item) => item.id === booking.customerId);

  return (
    <SuccessView
      booking={booking}
      tour={tour}
      departureDate={departure?.startDate ?? null}
      email={customer?.email ?? ""}
    />
  );
}
