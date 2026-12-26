import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";
import { CheckoutWizard } from "@/components/checkout/checkout-wizard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title"), description: t("lede") };
}

/**
 * Checkout reads `?tour=`, `?departure=` and `?step=` from the query string,
 * which Cache Components treats as request-time data — hence `instant = false`
 * (L-027). Making it client-only instead would break the deep link the tour
 * page's booking widget needs.
 */
export const instant = false;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Checkout (brief §8.15). The page only resolves data and the deep-link params;
 * `CheckoutWizard` owns the draft and the four steps.
 */
export default async function CheckoutPage({
  params,
  searchParams,
}: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = (await searchParams) as Record<string, string | string[] | undefined>;

  // Falls back to the flagship tour the rest of the demo links to, so /checkout
  // is never an empty shell when opened directly.
  const slug = one(query.tour) ?? "kyoto-autumn-lanterns";
  const tour = await api.tours.bySlug(slug);
  if (!tour) notFound();

  const departures = await api.tours.departures(tour.id);
  const requestedDeparture = one(query.departure);
  const firstAvailable = departures.find((departure) => departure.status !== "sold-out");

  const adults = clamp(Number(one(query.adults)), 1, 9, 2);
  const children = clamp(Number(one(query.children)), 0, 8, 0);
  const infants = clamp(Number(one(query.infants)), 0, 4, 0);

  // The demo traveler prefills the lead fields, as the brief asks for a signed-in
  // visitor (brief §8.15 step 1).
  const customer = getDatabase().customers.find((item) => item.id === "cus-sara-ahmadi");

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6">
      <CheckoutWizard
        tour={tour}
        departures={departures}
        initial={{
          departureId:
            requestedDeparture && departures.some((item) => item.id === requestedDeparture)
              ? requestedDeparture
              : (firstAvailable?.id ?? null),
          adults,
          children,
          infants,
          step: one(query.step),
        }}
        prefill={
          customer
            ? {
                email: customer.email,
                phone: customer.phone,
                name: `${customer.firstName} ${customer.lastName}`,
                country: customer.country,
              }
            : null
        }
      />
    </div>
  );
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value) || value === 0) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}
