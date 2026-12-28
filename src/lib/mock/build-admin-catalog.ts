import type { Booking } from "@/lib/schemas";
import type { Destination, Extra, Stay } from "@/lib/schemas";
import type {
  AdminDestinationDetail,
  AdminDestinationInput,
  AdminDestinationList,
  AdminExtraInput,
  AdminExtraList,
  AdminStayInput,
  AdminStayList,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";
import { listAdminTours } from "./build-tours";

export function listAdminDestinations(db: MockDatabase, bookings: Booking[]): AdminDestinationList {
  const revenueByDestination = new Map<string, { revenue: number; bookings: number }>();
  for (const booking of bookings) {
    if (booking.status === "cancelled") continue;
    const tour = db.tours.find((t) => t.id === booking.tourId);
    if (!tour) continue;
    const entry = revenueByDestination.get(tour.destinationId) ?? { revenue: 0, bookings: 0 };
    entry.revenue += booking.totalCents;
    entry.bookings += 1;
    revenueByDestination.set(tour.destinationId, entry);
  }

  const tourCountByDest = new Map<string, number>();
  for (const tour of db.tours) {
    tourCountByDest.set(tour.destinationId, (tourCountByDest.get(tour.destinationId) ?? 0) + 1);
  }
  const stayCountByDest = new Map<string, number>();
  for (const stay of db.stays) {
    stayCountByDest.set(stay.destinationId, (stayCountByDest.get(stay.destinationId) ?? 0) + 1);
  }

  const rows = db.destinations.map((dest) => {
    const rev = revenueByDestination.get(dest.id) ?? { revenue: 0, bookings: 0 };
    return {
      id: dest.id,
      slug: dest.slug,
      name: dest.name,
      country: dest.country,
      countryCode: dest.countryCode,
      region: dest.region,
      tourCount: tourCountByDest.get(dest.id) ?? 0,
      stayCount: stayCountByDest.get(dest.id) ?? 0,
      revenueCents: rev.revenue,
      bookingsCount: rev.bookings,
      lat: dest.lat,
      lng: dest.lng,
    };
  });

  const withTours = db.destinations.filter((d) => (tourCountByDest.get(d.id) ?? 0) > 0).length;
  const withStays = db.destinations.filter((d) => (stayCountByDest.get(d.id) ?? 0) > 0).length;

  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: db.destinations.length, withTours, withStays },
  };
}

export function adminDestinationDetail(
  db: MockDatabase,
  bookings: Booking[],
  id: string,
): AdminDestinationDetail | null {
  const destination = db.destinations.find((d) => d.id === id);
  if (!destination) return null;

  const tourList = listAdminTours(db, bookings, { destinationId: id });
  const stays = db.stays.filter((s) => s.destinationId === id);

  const rev = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => {
      const tour = db.tours.find((t) => t.id === b.tourId);
      if (!tour || tour.destinationId !== id) return sum;
      return sum + b.totalCents;
    }, 0);
  const bookingsCount = bookings.filter((b) => {
    if (b.status === "cancelled") return false;
    const tour = db.tours.find((t) => t.id === b.tourId);
    return !!tour && tour.destinationId === id;
  }).length;

  return {
    destination,
    tours: tourList.rows,
    stays,
    revenueCents: rev,
    bookingsCount,
  };
}

function slugFromName(name: string, fallback: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

/** Build a full destination from the create/edit form; missing nested data keeps seed defaults. */
export function destinationFromInput(
  input: AdminDestinationInput,
  base?: Destination,
): Destination {
  const stamp = Date.now().toString(36);
  const id = base?.id ?? `dest-local-${stamp}`;
  return {
    id,
    slug: base?.slug ?? slugFromName(input.nameEn, id),
    name: { en: input.nameEn.trim(), fa: input.nameFa.trim() || input.nameEn.trim() },
    country: { en: input.countryEn.trim(), fa: input.countryFa.trim() || input.countryEn.trim() },
    countryCode: input.countryCode.trim().toUpperCase().slice(0, 2),
    region: (input.region as Destination["region"]) || "asia",
    lat: input.lat,
    lng: input.lng,
    currency: input.currency.trim().toUpperCase().slice(0, 3) || "USD",
    language: base?.language ?? { en: "Local language", fa: "زبان محلی" },
    timezone: input.timezone.trim() || "UTC",
    bestMonths: input.bestMonths.length > 0 ? input.bestMonths : [4, 5, 9, 10],
    visaNote: { en: input.visaEn.trim(), fa: input.visaFa.trim() || input.visaEn.trim() },
    summary: { en: input.summaryEn.trim(), fa: input.summaryFa.trim() || input.summaryEn.trim() },
    climate:
      base?.climate ??
      Array.from({ length: 12 }, (_, index) => ({
        month: index + 1,
        tempC: 18,
        rainMm: 40,
        crowd: 3,
      })),
    images: base?.images ?? ["dest-default"],
  };
}

export function extraFromInput(input: AdminExtraInput, base?: Extra): Extra {
  const stamp = Date.now().toString(36);
  return {
    id: base?.id ?? `ext-local-${stamp}`,
    name: { en: input.nameEn.trim(), fa: input.nameFa.trim() || input.nameEn.trim() },
    category: input.category,
    priceCents: Math.max(0, Math.round(input.priceCents)),
    description: {
      en: input.descriptionEn.trim(),
      fa: input.descriptionFa.trim() || input.descriptionEn.trim(),
    },
    image: base?.image ?? "extra-default",
  };
}

export function stayFromInput(input: AdminStayInput, base?: Stay): Stay {
  const stamp = Date.now().toString(36);
  return {
    id: base?.id ?? `stay-local-${stamp}`,
    name: { en: input.nameEn.trim(), fa: input.nameFa.trim() || input.nameEn.trim() },
    destinationId: input.destinationId,
    stars: Math.min(5, Math.max(1, Math.round(input.stars))),
    roomType: {
      en: input.roomTypeEn.trim(),
      fa: input.roomTypeFa.trim() || input.roomTypeEn.trim(),
    },
    amenities: input.amenities,
    rating: Math.min(5, Math.max(0, input.rating)),
    images: base?.images ?? [],
  };
}

export function listAdminExtras(db: MockDatabase): AdminExtraList {
  const rows = db.extras.map((extra: Extra) => ({
    id: extra.id,
    name: extra.name,
    category: extra.category,
    priceCents: extra.priceCents,
    description: extra.description,
  }));
  return { rows, filteredTotal: rows.length };
}

export function listAdminStays(db: MockDatabase): AdminStayList {
  const destName = new Map(db.destinations.map((d) => [d.id, d.name]));
  const rows = db.stays.map((stay: Stay) => ({
    id: stay.id,
    name: stay.name,
    destinationId: stay.destinationId,
    destinationName: destName.get(stay.destinationId) ?? { en: stay.destinationId, fa: stay.destinationId },
    stars: stay.stars,
    roomType: stay.roomType,
    rating: stay.rating,
    amenities: stay.amenities,
    amenitiesCount: stay.amenities.length,
  }));
  return { rows, filteredTotal: rows.length };
}