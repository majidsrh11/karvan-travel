/**
 * Tours module view models, computed from the seeded rows.
 *
 * A tour joins its destination, departures and bookings; every number is derived
 * so the console never types a figure by hand (brief §11).
 */
import type { Booking, Tour } from "@/lib/schemas";
import type {
  AdminTourCreateInput,
  AdminTourDetail,
  AdminTourFilters,
  AdminTourList,
  AdminTourPatch,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";
import { toBookingRow } from "./build-bookings";
import { toDepartureRow } from "./build-departures";


function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function listAdminTours(
  db: MockDatabase,
  bookings: Booking[],
  filters: AdminTourFilters = {},
): AdminTourList {
  const revenueByTour = new Map<string, { revenue: number; bookings: number }>();
  for (const booking of bookings) {
    if (booking.status === "cancelled") continue;
    const entry = revenueByTour.get(booking.tourId) ?? { revenue: 0, bookings: 0 };
    entry.revenue += booking.totalCents;
    entry.bookings += 1;
    revenueByTour.set(booking.tourId, entry);
  }

  const departureStats = new Map<string, { sold: number; capacity: number }>();
  for (const departure of db.departures) {
    const entry = departureStats.get(departure.tourId) ?? { sold: 0, capacity: 0 };
    entry.sold += departure.sold;
    entry.capacity += departure.capacity;
    departureStats.set(departure.tourId, entry);
  }

  const rows = db.tours
    .map((tour) => {
      const revenue = revenueByTour.get(tour.id) ?? { revenue: 0, bookings: 0 };
      const stats = departureStats.get(tour.id) ?? { sold: 0, capacity: 0 };
      const destination = db.destinations.find((item) => item.id === tour.destinationId);
      return {
        id: tour.id,
        title: tour.title,
        bookings: revenue.bookings,
        revenueCents: revenue.revenue,
        rating: tour.ratingAvg,
        occupancyPercent:
          stats.capacity === 0 ? 0 : Math.round((stats.sold / stats.capacity) * 1000) / 10,
        slug: tour.slug,
        published: tour.published,
        signature: tour.signature,
        style: tour.style,
        durationDays: tour.durationDays,
        basePriceCents: tour.basePriceCents,
        destinationId: tour.destinationId,
        destinationName: destination?.name ?? { en: tour.destinationId, fa: tour.destinationId },
      };
    })
    .filter((row) => {
      const tour = db.tours.find((item) => item.id === row.id);
      if (!tour) return false;
      if (filters.published !== undefined && tour.published !== filters.published) return false;
      if (filters.style && tour.style !== filters.style) return false;
      if (filters.destinationId && tour.destinationId !== filters.destinationId) return false;
      if (filters.search) {
        const needle = filters.search.trim().toLowerCase();
        if (needle) {
          const haystack = [row.title.en, row.title.fa, tour.slug, tour.style].join(" ").toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.revenueCents - a.revenueCents);

  const publishedCount = db.tours.filter((tour) => tour.published).length;
  const draftCount = db.tours.length - publishedCount;
  const premiumCount = db.tours.filter((tour) => tour.signature).length;

  const counts: { status: "all" | "published" | "draft"; count: number }[] = [
    { status: "all", count: db.tours.length },
    { status: "published", count: publishedCount },
    { status: "draft", count: draftCount },
  ];

  return {
    rows,
    counts,
    filteredTotal: rows.length,
    kpis: {
      total: db.tours.length,
      published: publishedCount,
      draft: draftCount,
      premium: premiumCount,
    },
  };
}

export function adminTourDetail(
  db: MockDatabase,
  bookings: Booking[],
  id: string,
): AdminTourDetail | null {
  const tour = db.tours.find((item) => item.id === id);
  if (!tour) return null;

  const destination = db.destinations.find((item) => item.id === tour.destinationId) ?? null;

  const upcomingDepartures = db.departures
    .filter((departure) => departure.tourId === tour.id)
    .map((departure) => toDepartureRow(db, departure, bookings))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 8);

  const recentBookings = bookings
    .filter((booking) => booking.tourId === tour.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
    .map((booking) => toBookingRow(db, booking));

  const reviews = db.reviews
    .filter((review) => review.tourId === tour.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  const tourBookings = bookings.filter((booking) => booking.tourId === tour.id && booking.status !== "cancelled");
  const revenueCents = tourBookings.reduce((sum, booking) => sum + booking.totalCents, 0);
  const allDepartures = db.departures.filter((departure) => departure.tourId === tour.id);
  const sold = allDepartures.reduce((sum, departure) => sum + departure.sold, 0);
  const capacity = allDepartures.reduce((sum, departure) => sum + departure.capacity, 0);
  const occupancyPercent = capacity === 0 ? 0 : Math.round((sold / capacity) * 1000) / 10;

  // Modelled views: a simple multiple of bookings + reviews, labelled in the UI.
  const views = Math.max(120, tourBookings.length * 38 + reviews.length * 14 + 120);
  const conversionPercent =
    views === 0 ? 0 : Math.round((tourBookings.length / views) * 1000) / 10;

  return {
    tour,
    destination: destination
      ? { id: destination.id, name: destination.name, countryCode: destination.countryCode }
      : null,
    upcomingDepartures,
    recentBookings,
    reviews,
    performance: {
      views,
      conversionPercent,
      revenueCents,
      occupancyPercent,
      ratingAvg: tour.ratingAvg,
      ratingCount: tour.ratingCount,
    },
  };
}

export function tourFromCreateInput(
  db: MockDatabase,
  input: AdminTourCreateInput,
): Tour {
  const id = `tour-local-${Date.now().toString(36)}`;
  const slugBase = slugify(input.titleEn || input.titleFa) || id;
  const slug = `${slugBase}-${id.slice(-4)}`;
  const now = new Date().toISOString();
  const itinerary = input.itinerary.map((day, index) => ({
    day: index + 1,
    title: { en: day.titleEn, fa: day.titleFa },
    description: { en: day.descriptionEn, fa: day.descriptionFa },
    stops: [],
    meals: [] as Tour["itinerary"][number]["meals"],
    stayId: null,
    image: db.destinations.find((item) => item.id === input.destinationId)?.images?.[0] ?? "",
  }));

  const tour: Tour = {
    id,
    slug,
    title: { en: input.titleEn, fa: input.titleFa },
    summary: { en: input.summaryEn, fa: input.summaryFa },
    destinationId: input.destinationId,
    destinationIds: [input.destinationId],
    style: input.style,
    groupType: input.groupType,
    activityLevel: input.activityLevel,
    languages: ["en", "fa"],
    startCity: db.destinations.find((item) => item.id === input.destinationId)?.name ?? { en: "", fa: "" },
    endCity: db.destinations.find((item) => item.id === input.destinationId)?.name ?? { en: "", fa: "" },
    durationDays: input.durationDays,
    durationNights: Math.max(0, input.durationDays - 1),
    maxTravelersPerBooking: input.maxTravelersPerBooking,
    signature: input.signature,
    published: input.published,
    basePriceCents: input.basePriceCents,
    childPercent: input.childPercent,
    infantPercent: input.infantPercent,
    singleSupplementCents: input.singleSupplementCents,
    discountPercent: input.discountPercent,
    depositPercent: input.depositPercent,
    highlights: input.highlights.map((text) => ({ en: text, fa: text })),
    itinerary: itinerary.length > 0 ? itinerary : [{ day: 1, title: { en: "Day 1", fa: "روز ۱" }, description: { en: "", fa: "" }, stops: [], meals: [], stayId: null, image: "" }],
    inclusions: input.inclusions.map((text) => ({ en: text, fa: text })),
    exclusions: input.exclusions.map((text) => ({ en: text, fa: text })),
    designerNote: { en: "", fa: "" },
    designerId: "staff-daniel",
    images: db.destinations.find((item) => item.id === input.destinationId)?.images?.slice(0, 2) ?? [],
    createdAt: now,
    ratingAvg: 0,
    ratingCount: 0,
    badges: input.signature ? ["signature"] : [],
  };
  return tour;
}


export function applyTourPatch(tour: Tour, patch: AdminTourPatch): Tour {
  return {
    ...tour,
    ...(patch.title ? { title: patch.title } : {}),
    ...(patch.summary ? { summary: patch.summary } : {}),
    ...(patch.basePriceCents !== undefined ? { basePriceCents: patch.basePriceCents } : {}),
    ...(patch.published !== undefined ? { published: patch.published } : {}),
    ...(patch.signature !== undefined ? { signature: patch.signature, badges: patch.signature ? ["signature"] : tour.badges.filter((b) => b !== "signature") } : {}),
    ...(patch.discountPercent !== undefined ? { discountPercent: patch.discountPercent } : {}),
  };
}
