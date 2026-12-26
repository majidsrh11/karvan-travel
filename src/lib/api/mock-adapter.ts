/**
 * Mock adapter — implements KarvanApi over the seeded in-memory database.
 * Mutations live in a module-local overlay so a buyer can book a trip and see
 * it in the account and admin areas; `resetDemoData()` returns to the seed.
 */
import type { KarvanApi, NewBookingInput, NewLeadInput, Paginated, TourFilter } from "./types";
import type { Booking, Lead, Tour } from "@/lib/schemas";
import { getDatabase } from "@/lib/mock/db";
import {
  addLeadOverlay,
  clearOverlays,
  readBookingsOverlay,
  readLeadsOverlay,
  upsertBookingOverlay,
} from "@/lib/mock/local-overlay";
import { makeBookingRef } from "@/lib/checkout/pricing";
import { wrapAdapterWithNetwork } from "./mock-network";

/**
 * In-tab cache of the persisted overlay. `localStorage` is the source of truth
 * (so a booking survives a navigation or a reload and shows up in the account
 * and admin areas); this map only avoids re-parsing on every read.
 */
const bookingsOverlay = new Map<string, Booking>();
const leadsOverlay: Lead[] = [];
let overlaysLoaded = false;

function loadOverlays(): void {
  if (overlaysLoaded) return;
  overlaysLoaded = true;
  for (const booking of readBookingsOverlay()) bookingsOverlay.set(booking.id, booking);
  leadsOverlay.push(...readLeadsOverlay());
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function matchesTour(tour: Tour, filter: TourFilter): boolean {
  if (filter.destinationId && tour.destinationId !== filter.destinationId) return false;
  if (filter.style && tour.style !== filter.style) return false;
  if (filter.groupType && tour.groupType !== filter.groupType) return false;
  if (filter.signature !== undefined && tour.signature !== filter.signature) return false;
  if (filter.minPriceCents !== undefined && tour.basePriceCents < filter.minPriceCents) return false;
  if (filter.maxPriceCents !== undefined && tour.basePriceCents > filter.maxPriceCents) return false;
  if (filter.minDays !== undefined && tour.durationDays < filter.minDays) return false;
  if (filter.maxDays !== undefined && tour.durationDays > filter.maxDays) return false;
  if (filter.minRating !== undefined && tour.ratingAvg < filter.minRating) return false;
  if (filter.search) {
    const needle = filter.search.toLowerCase();
    const haystack = [tour.title.en, tour.title.fa, tour.summary.en, tour.summary.fa, tour.slug]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

function sortTours(tours: Tour[], sort: TourFilter["sort"]): Tour[] {
  const copy = [...tours];
  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => a.basePriceCents - b.basePriceCents);
    case "price-desc":
      return copy.sort((a, b) => b.basePriceCents - a.basePriceCents);
    case "rating":
      return copy.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
    case "duration":
      return copy.sort((a, b) => a.durationDays - b.durationDays);
    case "soonest": {
      const db = getDatabase();
      const next = (tour: Tour) =>
        db.departures
          .filter((departure) => departure.tourId === tour.id && departure.status !== "sold-out")
          .map((departure) => departure.startDate)
          .sort()[0] ?? "9999-12-31";
      return copy.sort((a, b) => next(a).localeCompare(next(b)));
    }
    default:
      return copy.sort(
        (a, b) =>
          Number(b.signature) - Number(a.signature) ||
          b.ratingAvg - a.ratingAvg ||
          b.ratingCount - a.ratingCount,
      );
  }
}

export const mockAdapter: KarvanApi = {
  tours: {
    async list(filter = {}) {
      const db = getDatabase();
      const page = filter.page ?? 1;
      const pageSize = filter.pageSize ?? 12;
      const filtered = sortTours(
        db.tours.filter((tour) => tour.published && matchesTour(tour, filter)),
        filter.sort,
      );
      const start = (page - 1) * pageSize;
      return {
        items: clone(filtered.slice(start, start + pageSize)),
        total: filtered.length,
        page,
        pageSize,
      } satisfies Paginated<Tour>;
    },
    async bySlug(slug) {
      const tour = getDatabase().tours.find((item) => item.slug === slug);
      return tour ? clone(tour) : null;
    },
    async byId(id) {
      const tour = getDatabase().tours.find((item) => item.id === id);
      return tour ? clone(tour) : null;
    },
    async departures(tourId) {
      return clone(
        getDatabase()
          .departures.filter((departure) => departure.tourId === tourId)
          .sort((a, b) => a.startDate.localeCompare(b.startDate)),
      );
    },
    async similar(tourId, limit = 6) {
      const db = getDatabase();
      const tour = db.tours.find((item) => item.id === tourId);
      if (!tour) return [];
      return clone(
        db.tours
          .filter(
            (item) =>
              item.published &&
              item.id !== tourId &&
              (item.style === tour.style || item.destinationId === tour.destinationId),
          )
          .slice(0, limit),
      );
    },
  },

  destinations: {
    async list() {
      return clone(getDatabase().destinations);
    },
    async bySlug(slug) {
      const destination = getDatabase().destinations.find((item) => item.slug === slug);
      return destination ? clone(destination) : null;
    },
    async tours(destinationId) {
      return clone(
        getDatabase().tours.filter(
          (tour) =>
            tour.published &&
            (tour.destinationId === destinationId || tour.destinationIds.includes(destinationId)),
        ),
      );
    },
  },

  stays: {
    async list(destinationId) {
      const db = getDatabase();
      return clone(
        destinationId ? db.stays.filter((stay) => stay.destinationId === destinationId) : db.stays,
      );
    },
  },

  extras: {
    async list() {
      return clone(getDatabase().extras);
    },
  },

  reviews: {
    async forTour(tourId, limit = 20) {
      return clone(
        getDatabase()
          .reviews.filter((review) => review.tourId === tourId && review.status === "published")
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, limit),
      );
    },
  },

  journal: {
    async list(limit = 18) {
      return clone(
        getDatabase()
          .journal.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
          .slice(0, limit),
      );
    },
    async bySlug(slug) {
      const post = getDatabase().journal.find((item) => item.slug === slug);
      return post ? clone(post) : null;
    },
  },

  bookings: {
    async list(customerId) {
      loadOverlays();
      const db = getDatabase();
      const merged = [
        ...Array.from(bookingsOverlay.values()),
        ...db.bookings.filter((booking) => !bookingsOverlay.has(booking.id)),
      ];
      return clone(
        customerId ? merged.filter((booking) => booking.customerId === customerId) : merged,
      );
    },
    async byRef(ref) {
      const all = await this.list();
      return all.find((booking) => booking.ref === ref) ?? null;
    },
    async create(input: NewBookingInput) {
      loadOverlays();
      const db = getDatabase();
      const tour = db.tours.find((item) => item.id === input.tourId);
      if (!tour) throw new Error(`Unknown tour ${input.tourId}`);
      const id = `bkg-local-${bookingsOverlay.size + 1}`;
      const now = new Date().toISOString();
      const booking: Booking = {
        id,
        // `makeBookingRef` takes an injectable random source so the shape stays
        // testable; the prefix is the same one the seed data uses (L-024: never
        // call randomness in a render, only inside this event-time path).
        ref: makeBookingRef(),
        tourId: input.tourId,
        departureId: input.departureId,
        customerId: input.customerId,
        status: input.status ?? "pending",
        adults: input.adults,
        children: input.children,
        infants: input.infants,
        totalCents: input.totalCents,
        paidCents: input.paidCents ?? 0,
        currency: "USD",
        channel: "direct",
        couponCode: input.couponCode ?? null,
        paymentMethod: input.paymentMethod,
        extraIds: input.extraIds,
        createdAt: now,
        updatedAt: now,
      };
      bookingsOverlay.set(id, booking);
      // Mirror into localStorage so the booking survives a navigation and shows
      // up in `/account/trips` and `/admin/bookings` (brief §8.15).
      upsertBookingOverlay(booking);
      return clone(booking);
    },
    async payBalance(bookingId, amountCents) {
      loadOverlays();
      const all = await this.list();
      const existing = all.find((booking) => booking.id === bookingId);
      if (!existing) throw new Error(`Unknown booking ${bookingId}`);
      const paidCents = Math.min(existing.totalCents, existing.paidCents + amountCents);
      const updated: Booking = {
        ...existing,
        paidCents,
        status: paidCents >= existing.totalCents ? "fully-paid" : existing.status,
        updatedAt: new Date().toISOString(),
      };
      bookingsOverlay.set(bookingId, updated);
      upsertBookingOverlay(updated);
      return clone(updated);
    },
  },

  customers: {
    async byId(id) {
      const customer = getDatabase().customers.find((item) => item.id === id);
      return customer ? clone(customer) : null;
    },
    async travelers(customerId) {
      return clone(
        getDatabase().travelers.filter((traveler) => traveler.customerId === customerId),
      );
    },
  },

  guides: {
    async list() {
      return clone(getDatabase().guides);
    },
  },

  leads: {
    async list() {
      return clone([...leadsOverlay, ...getDatabase().leads]);
    },
    async create(input: NewLeadInput) {
      const now = new Date().toISOString();
      const lead: Lead = {
        id: `lead-local-${leadsOverlay.length + 1}`,
        name: input.name,
        email: input.email,
        destination: input.destination,
        travelers: input.travelers,
        budgetCents: input.budgetCents,
        stage: "new",
        valueCents: input.budgetCents,
        ownerId: "staff-daniel",
        createdAt: now,
        updatedAt: now,
      };
      addLeadOverlay(lead);
      return clone(lead);
    },
  },

  async resetDemoData() {
    bookingsOverlay.clear();
    leadsOverlay.length = 0;
    overlaysLoaded = false;
    clearOverlays();
  },
};

/**
 * The adapter every caller sees: identical API, but each request passes through
 * the simulated 150–600ms delay and the seeded error toggle (brief §3).
 */
export const mockApi = wrapAdapterWithNetwork(mockAdapter);
