/**
 * Mock adapter — implements KarvanApi over the seeded in-memory database.
 * Mutations live in a module-local overlay so a buyer can book a trip and see
 * it in the account and admin areas; `resetDemoData()` returns to the seed.
 */
import type { KarvanApi, NewBookingInput, NewLeadInput, Paginated, TourFilter } from "./types";
import type {
  AccountTransaction,
  MessageAttachment,
  MessageThread,
  NotificationPreference,
  RewardEntry,
  SavedCard,
  WishlistCollection,
  WishlistItem,
} from "@/lib/schemas/account";
import type { Booking, Coupon, Customer, Departure, Destination, Extra, GiftCard, Invoice, Lead, Notification, Refund, Review, Stay, Tour, Traveler } from "@/lib/schemas";
import type { AdminReviewPatch, AdminSettingsField } from "@/lib/schemas/admin";
import type {
  AdminBannerRow,
  AdminGiftCardRow,
  AdminPayoutRow,
  AdminReferralRow,
} from "@/lib/schemas/admin";
import { getDatabase } from "@/lib/mock/db";
import type { MockDatabase } from "@/lib/mock/db";
import { buildAdminDashboard, searchAdmin } from "@/lib/mock/build-admin";
import {
  adminBookingCalendar,
  adminBookingDetail,
  adminBookingOptions,
  listAdminBookings,
  toBookingRow,
} from "@/lib/mock/build-bookings";
import {
  adminDepartureCalendar,
  adminDepartureDetail,
  adminDepartureOptions,
  listAdminDepartures,
} from "@/lib/mock/build-departures";
import {
  listAdminTours,
  adminTourDetail,
  tourFromCreateInput,
  applyTourPatch,
} from "@/lib/mock/build-tours";
import {
  adminDestinationDetail,
  destinationFromInput,
  extraFromInput,
  listAdminDestinations,
  listAdminExtras,
  listAdminStays,
  stayFromInput,
} from "@/lib/mock/build-admin-catalog";
import {
  adminCustomerDetail,
  listAdminCustomers,
  listAdminSegments,
} from "@/lib/mock/build-admin-customers";
import {
  adminInvoiceDetail,
  listAdminInvoices,
  listAdminPayments,
  listAdminRefunds,
} from "@/lib/mock/build-admin-finance";
import {
  adminFinanceReport,
  adminJournalDetail,
  adminLeadDetail,
  adminReportsHub,
  adminSettingsSection,
  adminSupplierDetail,
  adminSupportDetail,
  listAdminAgents,
  listAdminBanners,
  listAdminFaqs,
  listAdminGiftCards,
  listAdminGuides,
  listAdminJournal,
  listAdminLeads,
  listAdminMedia,
  listAdminPages,
  listAdminPayouts,
  listAdminPromotions,
  listAdminReferrals,
  listAdminReviews,
  listAdminSuppliers,
  listAdminSupport,
  replyAdminSupport,
} from "@/lib/mock/build-admin-ops";
import { calculateRefund, fareAdjustment, slugify } from "@/lib/account/logic";
import {
  ACCOUNT_KEYS,
  ADMIN_SETTINGS_KEY,
  BANNERS_KEY,
  CUSTOMERS_KEY,
  DEPARTURES_KEY,
  DESTINATIONS_KEY,
  EXTRAS_KEY,
  GIFTCARDS_KEY,
  INVOICES_KEY,
  PAYOUTS_KEY,
  REFERRALS_KEY,
  REVIEWS_KEY,
  STAYS_KEY,
  addDeletedId,
  addLeadOverlay,
  clearOverlays,
  readBookingsOverlay,
  readDeletedIds,
  readDocumentOverlay,
  readLeadsOverlay,
  readNotificationOverlay,
  readNotificationPrefs,
  readObject,
  readOverlay,
  readPreferencesOverlay,
  readProfileOverlay,
  readRefundOverlay,
  readReviewOverlay,
  readRewardOverlay,
  readSavedCards,
  readSecurityOverlay,
  readThreadOverlay,
  readToursOverlay,
  readTravelerOverlay,
  readWishlistCollections,
  readWishlistItems,
  addArchivedTourId,
  readArchivedTourIds,
  upsertBookingOverlay,
  upsertOverlay,
  upsertTourOverlay,
  writeObject,
} from "@/lib/mock/local-overlay";
import { makeBookingRef } from "@/lib/checkout/pricing";
import { wrapAdapterWithNetwork } from "./mock-network";

/** Seed rows minus deleted ids, overwritten by overlay rows with the same id. */
function mergeRows<T extends { id: string }>(
  seed: T[],
  overlay: T[],
  deleted: string[] = [],
): T[] {
  const map = new Map<string, T>();
  for (const row of seed) if (!deleted.includes(row.id)) map.set(row.id, row);
  for (const row of overlay) if (!deleted.includes(row.id)) map.set(row.id, row);
  return Array.from(map.values());
}

/** Seed customers + demo-created customers. */
function mergedCustomersDb(): MockDatabase {
  const db = getDatabase();
  return { ...db, customers: mergeRows(db.customers, readOverlay<Customer>(CUSTOMERS_KEY)) };
}

/** Seed catalog rows overwritten by demo edits/creates. */
function mergedCatalogDb(): MockDatabase {
  const db = getDatabase();
  return {
    ...db,
    destinations: mergeRows(db.destinations, readOverlay<Destination>(DESTINATIONS_KEY)),
    extras: mergeRows(db.extras, readOverlay<Extra>(EXTRAS_KEY)),
    stays: mergeRows(db.stays, readOverlay<Stay>(STAYS_KEY)),
  };
}

/** Seed departures overwritten by console edits and new departures. */
function mergedDeparturesDb(): MockDatabase {
  const db = getDatabase();
  return {
    ...db,
    // Customer edits from a booking card must show on the booking detail too.
    customers: mergeRows(db.customers, readOverlay<Customer>(CUSTOMERS_KEY)),
    departures: mergeRows(db.departures, readOverlay<Departure>(DEPARTURES_KEY)),
  };
}

/** Seed invoices plus the ones created in the console (L-057). */
function mergedInvoicesDb(): MockDatabase {
  const db = getDatabase();
  return { ...db, invoices: mergeRows(db.invoices, readOverlay<Invoice>(INVOICES_KEY)) };
}

/** Seed + persisted tours, minus archived ones (L-040). */
function mergedToursDb(): MockDatabase {
  loadOverlays();
  const db = getDatabase();
  const archived = new Set(readArchivedTourIds());
  const tours = [
    ...db.tours
      .filter((tour) => !archived.has(tour.id))
      .map((tour) => toursOverlay.get(tour.id) ?? tour),
    ...Array.from(toursOverlay.values()).filter(
      (tour) => !db.tours.some((row) => row.id === tour.id) && !archived.has(tour.id),
    ),
  ];
  return { ...db, tours };
}

function accountTransactionSeed(): AccountTransaction[] {
  return getDatabase().account.transactions;
}

/** Seed refunds plus the ones recorded when a booking was cancelled. */
function mergedRefunds(): Refund[] {
  return mergeRows(getDatabase().refunds, readRefundOverlay());
}

/** Seed reviews with the moderation overlay (status, operator reply) applied. */
function mergedReviewsDb(): MockDatabase {
  const db = getDatabase();
  const patches = readOverlay<AdminReviewPatch>(REVIEWS_KEY);
  if (patches.length === 0) return db;
  const map = new Map(patches.map((patch) => [patch.id, patch]));
  return {
    ...db,
    reviews: db.reviews.map((review) => {
      const patch = map.get(review.id);
      if (!patch) return review;
      return {
        ...review,
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.operatorReply !== undefined ? { operatorReply: patch.operatorReply } : {}),
      };
    }),
  };
}

/** Writes one moderation edit into the persisted overlay (L-040 pattern). */
function patchAdminReview(id: string, patch: Omit<AdminReviewPatch, "id">): boolean {
  if (!getDatabase().reviews.some((review) => review.id === id)) return false;
  const current = readOverlay<AdminReviewPatch>(REVIEWS_KEY);
  const existing = current.find((entry) => entry.id === id) ?? { id };
  upsertOverlay(REVIEWS_KEY, { ...existing, ...patch, id });
  return true;
}

/** Seed + persisted bookings for one customer, without going through `this` (L-040). */
function mergedBookings(customerId?: string): Booking[] {
  loadOverlays();
  const db = getDatabase();
  const merged = [
    ...Array.from(bookingsOverlay.values()),
    ...db.bookings.filter((booking) => !bookingsOverlay.has(booking.id)),
  ];
  return customerId ? merged.filter((booking) => booking.customerId === customerId) : merged;
}

/**
 * In-tab cache of the persisted overlay. `localStorage` is the source of truth
 * (so a booking survives a navigation or a reload and shows up in the account
 * and admin areas); this map only avoids re-parsing on every read.
 */
const bookingsOverlay = new Map<string, Booking>();
const leadsOverlay: Lead[] = [];
const toursOverlay = new Map<string, Tour>();
let overlaysLoaded = false;

function loadOverlays(): void {
  if (overlaysLoaded) return;
  overlaysLoaded = true;
  for (const booking of readBookingsOverlay()) bookingsOverlay.set(booking.id, booking);
  leadsOverlay.push(...readLeadsOverlay());
  for (const tour of readToursOverlay()) toursOverlay.set(tour.id, tour);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

let refundSequence = 0;

/** Appends a refund row to the persisted account overlay (tracked in Payments). */
function recordAccountRefund(bookingId: string, amountCents: number, reason: string): Refund {
  refundSequence += 1;
  const refund: Refund = {
    id: `ref-local-${Date.now().toString(36)}-${refundSequence}`,
    bookingId,
    amountCents: Math.max(0, Math.round(amountCents)),
    reason,
    status: "requested",
    createdAt: new Date().toISOString(),
  };
  upsertOverlay(ACCOUNT_KEYS.refunds, refund);
  return refund;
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
    async mine(customerId) {
      const rows = mergeRows(
        getDatabase().reviews.filter((review) => review.customerId === customerId),
        readReviewOverlay(),
        readDeletedIds("reviews"),
      );
      return clone(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async create(customerId, input) {
      const review: Review = {
        id: `rev-local-${Date.now().toString(36)}`,
        tourId: input.tourId,
        customerId,
        bookingId: input.bookingId,
        rating: input.rating,
        categories: input.categories,
        title: input.title,
        body: input.body,
        language: "en",
        photos: input.photos,
        video: null,
        operatorReply: null,
        status: "published",
        helpfulVotes: 0,
        createdAt: new Date().toISOString(),
      };
      upsertOverlay(ACCOUNT_KEYS.reviews, review);
      return clone(review);
    },
    async update(id, patch) {
      const current = mergeRows(
        getDatabase().reviews,
        readReviewOverlay(),
        readDeletedIds("reviews"),
      ).find((review) => review.id === id);
      if (!current) throw new Error(`Unknown review ${id}`);
      const updated: Review = { ...current, ...patch };
      upsertOverlay(ACCOUNT_KEYS.reviews, updated);
      return clone(updated);
    },
    async remove(id) {
      addDeletedId("reviews", id);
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

  help: {
    async list() {
      return clone(getDatabase().help);
    },
  },

  search: {
    async index() {
      const db = getDatabase();
      const tours = sortTours(mergedToursDb().tours, "recommended").slice(0, 24);
      return clone({
        destinations: db.destinations.map(({ id, slug, name, country }) => ({
          id,
          slug,
          name,
          country,
        })),
        tours: tours.map(({ id, slug, title, durationDays }) => ({
          id,
          slug,
          title,
          durationDays,
        })),
        help: db.help.map(({ slug, category, title }) => ({ slug, category, title })),
      });
    },
  },

  announcement: {
    async current() {
      const rows = listAdminBanners(getDatabase()).rows.filter(
        (row) => row.placement === "announcement" && row.active,
      );
      rows.sort((a, b) => new Date(b.endsAt).getTime() - new Date(a.endsAt).getTime());
      const row = rows[0];
      return row ? { endsAt: row.endsAt } : null;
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
    async cancel(bookingId, input) {
      const existing = mergedBookings().find((booking) => booking.id === bookingId);
      if (!existing) throw new Error(`Unknown booking ${bookingId}`);
      if (existing.status === "cancelled") return clone(existing);
      const now = new Date().toISOString();
      const todayISO = now.slice(0, 10);
      const db = getDatabase();
      const departure = existing.departureId
        ? db.departures.find((row) => row.id === existing.departureId)
        : null;
      const updated: Booking = {
        ...existing,
        status: "cancelled",
        ...(input?.reason ? { cancellationReason: input.reason } : {}),
        updatedAt: now,
      };
      bookingsOverlay.set(bookingId, updated);
      upsertBookingOverlay(updated);
      // Record the refund the refund calculator says the traveler is owed, so
      // the Payments refund tracker shows it right away.
      if (existing.paidCents > 0) {
        const refund = calculateRefund(
          existing.paidCents,
          departure?.startDate ?? todayISO,
          todayISO,
        );
        if (refund.refundCents > 0) {
          recordAccountRefund(bookingId, refund.refundCents, input?.reason ?? "Cancellation");
        }
      }
      return clone(updated);
    },
    async changeDeparture(bookingId, departureId) {
      const existing = mergedBookings().find((booking) => booking.id === bookingId);
      if (!existing) throw new Error(`Unknown booking ${bookingId}`);
      if (existing.status === "cancelled" || existing.status === "completed") {
        throw new Error(`Booking ${bookingId} cannot be changed`);
      }
      if (existing.departureId === departureId) {
        throw new Error("The booking is already on this departure");
      }
      const db = getDatabase();
      const next = db.departures.find((row) => row.id === departureId);
      if (!next) throw new Error(`Unknown departure ${departureId}`);
      if (next.status === "sold-out") throw new Error(`Departure ${departureId} is sold out`);
      const current = existing.departureId
        ? db.departures.find((row) => row.id === existing.departureId)
        : null;
      const tour = db.tours.find((row) => row.id === existing.tourId);
      const currentUnit = current?.priceCents ?? tour?.basePriceCents ?? 0;
      const party = existing.adults + existing.children + existing.infants;
      const { newTotalCents } = fareAdjustment(
        existing.totalCents,
        currentUnit,
        next.priceCents ?? tour?.basePriceCents ?? 0,
        party,
      );
      const now = new Date().toISOString();
      const status: Booking["status"] =
        existing.paidCents >= newTotalCents && newTotalCents > 0
          ? "fully-paid"
          : existing.paidCents > 0
            ? "deposit-paid"
            : existing.status;
      const updated: Booking = {
        ...existing,
        departureId: next.id,
        totalCents: newTotalCents,
        status,
        updatedAt: now,
      };
      bookingsOverlay.set(bookingId, updated);
      upsertBookingOverlay(updated);
      // Paid more than the new total? The overpayment becomes a refund row.
      const refundCents = Math.max(0, existing.paidCents - newTotalCents);
      if (refundCents > 0) {
        recordAccountRefund(bookingId, refundCents, "Fare difference");
      }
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

  /* --------------------------------------------------------- traveler area */
  wishlist: {
    async collections(customerId) {
      const rows = mergeRows(
        getDatabase().account.wishlistCollections.filter((row) => row.customerId === customerId),
        readWishlistCollections(),
        readDeletedIds("wishlistCollections"),
      );
      return clone(rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    },
    async items(customerId) {
      return clone(
        mergeRows(
          getDatabase().account.wishlistItems.filter((row) => row.customerId === customerId),
          readWishlistItems(),
          readDeletedIds("wishlistItems"),
        ),
      );
    },
    async createCollection(customerId, input) {
      const now = new Date().toISOString();
      const id = `col-local-${Date.now().toString(36)}`;
      const collection: WishlistCollection = {
        id,
        customerId,
        slug: slugify(input.name) || id,
        name: input.name.trim(),
        description: input.description?.trim() ?? "",
        coverImages: [],
        shared: false,
        createdAt: now,
        updatedAt: now,
      };
      upsertOverlay(ACCOUNT_KEYS.wishlistCollections, collection);
      return clone(collection);
    },
    async updateCollection(id, patch) {
      const current = mergeRows(
        getDatabase().account.wishlistCollections,
        readWishlistCollections(),
        readDeletedIds("wishlistCollections"),
      ).find((row) => row.id === id);
      if (!current) throw new Error(`Unknown collection ${id}`);
      const updated: WishlistCollection = {
        ...current,
        ...patch,
        name: patch.name?.trim() || current.name,
        updatedAt: new Date().toISOString(),
      };
      upsertOverlay(ACCOUNT_KEYS.wishlistCollections, updated);
      return clone(updated);
    },
    async deleteCollection(id) {
      addDeletedId("wishlistCollections", id);
      const items = mergeRows(
        getDatabase().account.wishlistItems,
        readWishlistItems(),
        readDeletedIds("wishlistItems"),
      ).filter((item) => item.collectionId === id);
      for (const item of items) addDeletedId("wishlistItems", item.id);
    },
    async addItem(customerId, input) {
      const db = getDatabase();
      const tour = db.tours.find((row) => row.id === input.tourId);
      if (!tour) throw new Error(`Unknown tour ${input.tourId}`);
      const id = `wli-local-${Date.now().toString(36)}`;
      const item: WishlistItem = {
        id,
        customerId,
        collectionId: input.collectionId,
        tourId: input.tourId,
        note: input.note ?? "",
        priceDropAlert: input.priceDropAlert ?? true,
        priceAtAddCents: tour.basePriceCents,
        addedAt: new Date().toISOString(),
      };
      upsertOverlay(ACCOUNT_KEYS.wishlistItems, item);
      return clone(item);
    },
    async updateItem(id, patch) {
      const current = mergeRows(
        getDatabase().account.wishlistItems,
        readWishlistItems(),
        readDeletedIds("wishlistItems"),
      ).find((row) => row.id === id);
      if (!current) throw new Error(`Unknown wishlist item ${id}`);
      const updated: WishlistItem = { ...current, ...patch };
      upsertOverlay(ACCOUNT_KEYS.wishlistItems, updated);
      return clone(updated);
    },
    async removeItem(id) {
      addDeletedId("wishlistItems", id);
    },
  },

  accountPayments: {
    async cards(customerId) {
      const rows = mergeRows(
        getDatabase().account.cards.filter((row) => row.customerId === customerId),
        readSavedCards(),
        readDeletedIds("cards"),
      );
      return clone(rows.sort((a, b) => Number(b.isDefault) - Number(a.isDefault)));
    },
    async addCard(customerId, input) {
      const existing = mergeRows(
        getDatabase().account.cards.filter((row) => row.customerId === customerId),
        readSavedCards(),
        readDeletedIds("cards"),
      );
      const card: SavedCard = {
        id: `card-local-${Date.now().toString(36)}`,
        customerId,
        brand: input.brand,
        last4: input.last4,
        holder: input.holder.trim().toUpperCase(),
        expiryMonth: input.expiryMonth,
        expiryYear: input.expiryYear,
        isDefault: existing.length === 0,
      };
      upsertOverlay(ACCOUNT_KEYS.cards, card);
      return clone(card);
    },
    async removeCard(id) {
      addDeletedId("cards", id);
    },
    async setDefaultCard(customerId, id) {
      const rows = mergeRows(
        getDatabase().account.cards.filter((row) => row.customerId === customerId),
        readSavedCards(),
        readDeletedIds("cards"),
      );
      for (const row of rows) {
        upsertOverlay(ACCOUNT_KEYS.cards, { ...row, isDefault: row.id === id });
      }
      return this.cards(customerId);
    },
    async transactions(customerId) {
      return clone(
        accountTransactionSeed()
          .filter((row) => row.customerId === customerId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async invoices(customerId) {
      return clone(
        getDatabase()
          .invoices.filter((row) => row.customerId === customerId)
          .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)),
      );
    },
    async refunds(customerId) {
      const bookingIds = new Set(mergedBookings(customerId).map((booking) => booking.id));
      const rows = mergeRows(
        getDatabase().refunds.filter((row) => bookingIds.has(row.bookingId)),
        readRefundOverlay().filter((row) => bookingIds.has(row.bookingId)),
        [],
      );
      return clone(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async giftCards(customerId) {
      const customer = getDatabase().customers.find((row) => row.id === customerId);
      const name = customer ? `${customer.firstName} ${customer.lastName}` : "";
      return clone(
        getDatabase().giftCards.filter((card) => card.recipientName === name || card.status === "active").slice(0, 3),
      );
    },
  },

  rewards: {
    async entries(customerId) {
      const rows = mergeRows(
        getDatabase().account.rewardEntries.filter((row) => row.customerId === customerId),
        readRewardOverlay(),
        readDeletedIds("rewardEntries"),
      );
      return clone(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async referral(customerId) {
      void customerId;
      return clone(getDatabase().account.referral);
    },
    async redeem(customerId, points, rewardId) {
      const entry: RewardEntry = {
        id: `rew-local-${Date.now().toString(36)}`,
        customerId,
        points: -Math.abs(points),
        reason: { en: `Redeemed: ${rewardId}`, fa: `استفاده از امتیاز: ${rewardId}` },
        kind: "redeem",
        createdAt: new Date().toISOString(),
      };
      upsertOverlay(ACCOUNT_KEYS.rewardEntries, entry);
      return clone(entry);
    },
  },

  accountTravelers: {
    async list(customerId) {
      const rows = mergeRows(
        getDatabase().travelers.filter((row) => row.customerId === customerId),
        readTravelerOverlay(),
        readDeletedIds("travelers"),
      );
      return clone(rows);
    },
    async save(customerId, input) {
      const traveler: Traveler = { ...input, customerId };
      upsertOverlay(ACCOUNT_KEYS.travelers, traveler);
      return clone(traveler);
    },
    async remove(id) {
      addDeletedId("travelers", id);
    },
  },

  documents: {
    async list(customerId) {
      const rows = mergeRows(
        getDatabase().account.documents.filter((row) => row.customerId === customerId),
        readDocumentOverlay(),
        readDeletedIds("documents"),
      );
      return clone(rows.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
    },
    async add(customerId, input) {
      const document = {
        id: `doc-local-${Date.now().toString(36)}`,
        customerId,
        travelerId: input.travelerId,
        kind: input.kind,
        title: input.title,
        fileName: input.fileName,
        expiresAt: input.expiresAt,
        uploadedAt: new Date().toISOString(),
        offlineReady: true,
      };
      upsertOverlay(ACCOUNT_KEYS.documents, document);
      return clone(document);
    },
    async remove(id) {
      addDeletedId("documents", id);
    },
  },

  messages: {
    async threads(customerId) {
      const rows = mergeRows(
        getDatabase().account.threads.filter((row) => row.customerId === customerId),
        readThreadOverlay(),
        readDeletedIds("threads"),
      );
      return clone(rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    },
    async send(threadId, body, attachments: MessageAttachment[] = []) {
      const current = mergeRows(
        getDatabase().account.threads,
        readThreadOverlay(),
        readDeletedIds("threads"),
      ).find((row) => row.id === threadId);
      if (!current) throw new Error(`Unknown thread ${threadId}`);
      const now = new Date().toISOString();
      const updated: MessageThread = {
        ...current,
        status: "open",
        messages: [
          ...current.messages,
          {
            id: `msg-local-${Date.now().toString(36)}`,
            author: "customer",
            body,
            attachments,
            createdAt: now,
          },
        ],
        updatedAt: now,
      };
      upsertOverlay(ACCOUNT_KEYS.threads, updated);
      return clone(updated);
    },
    async markRead(threadId) {
      const current = mergeRows(
        getDatabase().account.threads,
        readThreadOverlay(),
        readDeletedIds("threads"),
      ).find((row) => row.id === threadId);
      if (!current) throw new Error(`Unknown thread ${threadId}`);
      const updated: MessageThread = { ...current, unread: false };
      upsertOverlay(ACCOUNT_KEYS.threads, updated);
      return clone(updated);
    },
    async rate(threadId, rating) {
      const current = mergeRows(
        getDatabase().account.threads,
        readThreadOverlay(),
        readDeletedIds("threads"),
      ).find((row) => row.id === threadId);
      if (!current) throw new Error(`Unknown thread ${threadId}`);
      const updated: MessageThread = {
        ...current,
        status: "resolved",
        satisfactionRating: rating,
      };
      upsertOverlay(ACCOUNT_KEYS.threads, updated);
      return clone(updated);
    },
  },

  notifications: {
    async list(customerId) {
      const rows = mergeRows(
        getDatabase().notifications.filter((row) => row.customerId === customerId),
        readNotificationOverlay(),
        readDeletedIds("notifications"),
      );
      return clone(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async markRead(id) {
      const current = mergeRows(
        getDatabase().notifications,
        readNotificationOverlay(),
        readDeletedIds("notifications"),
      ).find((row) => row.id === id);
      if (!current) throw new Error(`Unknown notification ${id}`);
      const updated: Notification = { ...current, read: true };
      upsertOverlay(ACCOUNT_KEYS.notifications, updated);
      return clone(updated);
    },
    async markAllRead(customerId) {
      const rows = mergeRows(
        getDatabase().notifications.filter((row) => row.customerId === customerId),
        readNotificationOverlay(),
        readDeletedIds("notifications"),
      );
      for (const row of rows) {
        if (!row.read) upsertOverlay(ACCOUNT_KEYS.notifications, { ...row, read: true });
      }
      return this.list(customerId);
    },
    async prefs(customerId) {
      const stored = readNotificationPrefs();
      if (stored && stored.customerId === customerId) return clone(stored);
      return clone(getDatabase().account.notificationPrefs);
    },
    async savePrefs(customerId, prefs) {
      const saved: NotificationPreference = { ...prefs, customerId };
      writeObject(ACCOUNT_KEYS.notificationPrefs, saved);
      return clone(saved);
    },
  },

  settings: {
    async profile(customerId) {
      const stored = readProfileOverlay();
      if (stored && stored.customerId === customerId) return clone(stored);
      return clone(getDatabase().account.profile);
    },
    async saveProfile(customerId, patch) {
      const stored = readProfileOverlay();
      const base = stored && stored.customerId === customerId ? stored : getDatabase().account.profile;
      const saved = { ...base, ...patch, customerId };
      writeObject(ACCOUNT_KEYS.profile, saved);
      return clone(saved);
    },
    async preferences(customerId) {
      const stored = readPreferencesOverlay();
      if (stored && stored.customerId === customerId) return clone(stored);
      return clone(getDatabase().account.preferences);
    },
    async savePreferences(customerId, patch) {
      const stored = readPreferencesOverlay();
      const base = stored && stored.customerId === customerId ? stored : getDatabase().account.preferences;
      const saved = { ...base, ...patch, customerId };
      writeObject(ACCOUNT_KEYS.preferences, saved);
      return clone(saved);
    },
    async security(customerId) {
      const stored = readSecurityOverlay();
      if (stored && stored.customerId === customerId) return clone(stored);
      return clone(getDatabase().account.security);
    },
    async saveSecurity(customerId, patch) {
      const stored = readSecurityOverlay();
      const base = stored && stored.customerId === customerId ? stored : getDatabase().account.security;
      const saved = { ...base, ...patch, customerId };
      writeObject(ACCOUNT_KEYS.security, saved);
      return clone(saved);
    },
    async deleteAccount() {
      clearOverlays();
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

  admin: {
    async dashboard(range = "30d") {
      // The overlay carries bookings made in `/checkout`, so the dashboard
      // summarises them as well (L-040).
      const db = getDatabase();
      return clone(buildAdminDashboard(db, range, mergedBookings()));
    },
    async search(query, scope = "all", limit = 8) {
      return clone(searchAdmin(mergedCustomersDb(), query, scope, limit));
    },
    bookings: {
      async list(filters = {}) {
        // Overlay bookings made in `/checkout` or in the ops wizard show up here
        // too (L-040).
        return clone(listAdminBookings(mergedDeparturesDb(), mergedBookings(), filters));
      },
      async byRef(ref) {
        return clone(
          adminBookingDetail(mergedDeparturesDb(), mergedBookings(), mergedRefunds(), ref),
        );
      },
      async options() {
        return clone(adminBookingOptions(mergedDeparturesDb()));
      },
      async calendar() {
        return clone(adminBookingCalendar(mergedDeparturesDb(), mergedBookings()));
      },
      async create(input) {
        loadOverlays();
        const db = mergedDeparturesDb();
        if (!db.tours.some((tour) => tour.id === input.tourId)) {
          throw new Error(`Unknown tour ${input.tourId}`);
        }
        if (input.departureId && !db.departures.some((row) => row.id === input.departureId)) {
          throw new Error(`Unknown departure ${input.departureId}`);
        }
        const now = new Date().toISOString();
        const totalCents = Math.max(0, Math.round(input.totalCents));
        const booking: Booking = {
          id: `bkg-local-${Date.now().toString(36)}`,
          // Event-time randomness only (L-024): this runs on submit, never render.
          ref: makeBookingRef(),
          tourId: input.tourId,
          departureId: input.departureId,
          customerId: input.customerId,
          status: input.status,
          adults: input.adults,
          children: input.children,
          infants: input.infants,
          totalCents,
          paidCents: Math.min(totalCents, Math.max(0, Math.round(input.paidCents))),
          currency: "USD",
          channel: input.channel,
          couponCode: input.couponCode ?? null,
          paymentMethod: input.paymentMethod,
          createdAt: now,
          updatedAt: now,
        };
        bookingsOverlay.set(booking.id, booking);
        upsertBookingOverlay(booking);
        return clone(toBookingRow(db, booking));
      },
      async update(ref, patch) {
        const existing = mergedBookings().find((booking) => booking.ref === ref);
        if (!existing) throw new Error(`Unknown booking ${ref}`);
        const updated: Booking = {
          ...existing,
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.departureId !== undefined ? { departureId: patch.departureId } : {}),
          ...(patch.adults !== undefined ? { adults: patch.adults } : {}),
          ...(patch.children !== undefined ? { children: patch.children } : {}),
          ...(patch.infants !== undefined ? { infants: patch.infants } : {}),
          ...(patch.totalCents !== undefined
            ? { totalCents: Math.max(0, Math.round(patch.totalCents)) }
            : {}),
          ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
          ...(patch.attachments !== undefined ? { attachments: patch.attachments } : {}),
          updatedAt: new Date().toISOString(),
        };
        bookingsOverlay.set(updated.id, updated);
        upsertBookingOverlay(updated);
        return clone(toBookingRow(mergedDeparturesDb(), updated));
      },
    },
    departures: {
      async list(filters = {}) {
        // Bookings made in the wizard count toward a departure's booked value.
        return clone(listAdminDepartures(mergedDeparturesDb(), mergedBookings(), filters));
      },
      async byId(id) {
        return clone(adminDepartureDetail(mergedDeparturesDb(), mergedBookings(), id));
      },
      async calendar() {
        return clone(adminDepartureCalendar(mergedDeparturesDb(), mergedBookings()));
      },
      async options() {
        return clone(adminDepartureOptions(mergedDeparturesDb()));
      },
      async create(input) {
        const db = mergedDeparturesDb();
        if (!db.tours.some((tour) => tour.id === input.tourId)) {
          throw new Error(`Unknown tour ${input.tourId}`);
        }
        const departure: Departure = {
          id: `dep-local-${Date.now().toString(36)}`,
          tourId: input.tourId,
          startDate: input.startDate,
          capacity: Math.max(1, Math.round(input.capacity)),
          sold: 0,
          held: 0,
          waitlist: 0,
          priceCents:
            input.priceCents === undefined || input.priceCents === null
              ? null
              : Math.max(0, Math.round(input.priceCents)),
          status: input.status ?? "on-request",
          guideId: input.guideId ?? null,
        };
        upsertOverlay(DEPARTURES_KEY, departure);
        return clone(departure);
      },
      async update(id, patch) {
        const existing = mergedDeparturesDb().departures.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown departure ${id}`);
        const updated: Departure = {
          ...existing,
          ...(patch.startDate !== undefined ? { startDate: patch.startDate } : {}),
          ...(patch.capacity !== undefined
            ? { capacity: Math.max(1, Math.round(patch.capacity)) }
            : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.guideId !== undefined ? { guideId: patch.guideId } : {}),
          ...(patch.priceCents !== undefined
            ? {
                priceCents:
                  patch.priceCents === null ? null : Math.max(0, Math.round(patch.priceCents)),
              }
            : {}),
        };
        upsertOverlay(DEPARTURES_KEY, updated);
        return clone(updated);
      },
    },
    tours: {
      async list(filters = {}) {
        return clone(listAdminTours(mergedToursDb(), mergedBookings(), filters));
      },
      async byId(id) {
        return clone(adminTourDetail(mergedToursDb(), mergedBookings(), id));
      },
      async create(input) {
        loadOverlays();
        const db = mergedToursDb();
        if (!db.destinations.some((row) => row.id === input.destinationId)) {
          throw new Error(`Unknown destination ${input.destinationId}`);
        }
        const tour = tourFromCreateInput(db, input);
        toursOverlay.set(tour.id, tour);
        upsertTourOverlay(tour);
        return clone(tour);
      },
      async update(id, patch) {
        loadOverlays();
        const db = mergedToursDb();
        const existing = db.tours.find((tour) => tour.id === id);
        if (!existing) throw new Error(`Unknown tour ${id}`);
        const updated = applyTourPatch(existing, patch);
        toursOverlay.set(updated.id, updated);
        upsertTourOverlay(updated);
        return clone(updated);
      },
      async duplicate(id) {
        loadOverlays();
        const db = mergedToursDb();
        const existing = db.tours.find((tour) => tour.id === id);
        if (!existing) throw new Error(`Unknown tour ${id}`);
        const copy: Tour = {
          ...existing,
          id: `tour-local-${Date.now().toString(36)}`,
          slug: `${existing.slug}-copy-${Date.now().toString(36).slice(-4)}`,
          title: { en: `${existing.title.en} (copy)`, fa: `${existing.title.fa} (کپی)` },
          published: false,
          createdAt: new Date().toISOString(),
        };
        toursOverlay.set(copy.id, copy);
        upsertTourOverlay(copy);
        return clone(copy);
      },
      async archive(id) {
        loadOverlays();
        addArchivedTourId(id);
      },
    },
    destinations: {
      async list() {
        return clone(listAdminDestinations(mergedCatalogDb(), mergedBookings()));
      },
      async byId(id) {
        return clone(adminDestinationDetail(mergedCatalogDb(), mergedBookings(), id));
      },
      async create(input) {
        const destination = destinationFromInput(input);
        upsertOverlay(DESTINATIONS_KEY, destination);
        return clone(destination);
      },
      async update(id, input) {
        const existing = mergedCatalogDb().destinations.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown destination ${id}`);
        const updated = destinationFromInput(input, existing);
        upsertOverlay(DESTINATIONS_KEY, updated);
        return clone(updated);
      },
    },
    extras: {
      async list() {
        return clone(listAdminExtras(mergedCatalogDb()));
      },
      async create(input) {
        const extra = extraFromInput(input);
        upsertOverlay(EXTRAS_KEY, extra);
        return clone(extra);
      },
      async update(id, input) {
        const existing = mergedCatalogDb().extras.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown extra ${id}`);
        const updated = extraFromInput(input, existing);
        upsertOverlay(EXTRAS_KEY, updated);
        return clone(updated);
      },
    },
    stays: {
      async list() {
        return clone(listAdminStays(mergedCatalogDb()));
      },
      async create(input) {
        const stay = stayFromInput(input);
        upsertOverlay(STAYS_KEY, stay);
        return clone(stay);
      },
      async update(id, input) {
        const existing = mergedCatalogDb().stays.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown stay ${id}`);
        const updated = stayFromInput(input, existing);
        upsertOverlay(STAYS_KEY, updated);
        return clone(updated);
      },
    },
    customers: {
      async list() {
        return clone(listAdminCustomers(mergedCustomersDb(), mergedBookings()));
      },
      async byId(id) {
        return clone(adminCustomerDetail(mergedCustomersDb(), mergedBookings(), id));
      },
      async segments() {
        return clone(listAdminSegments(mergedCustomersDb(), mergedBookings()));
      },
      async create(input) {
        const customer: Customer = {
          id: `cus-local-${Date.now().toString(36)}`,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: input.email.trim(),
          country: input.country.trim().toUpperCase().slice(0, 2),
          phone: input.phone.trim(),
          tier: input.tier,
          ltvCents: 0,
          tags: [],
          language: input.language,
          createdAt: new Date().toISOString(),
          marketingOptIn: input.marketingOptIn,
        };
        upsertOverlay(CUSTOMERS_KEY, customer);
        return clone(customer);
      },
      async update(id, patch) {
        const existing = mergedCustomersDb().customers.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown customer ${id}`);
        const updated: Customer = {
          ...existing,
          ...(patch.firstName !== undefined ? { firstName: patch.firstName.trim() } : {}),
          ...(patch.lastName !== undefined ? { lastName: patch.lastName.trim() } : {}),
          ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
          ...(patch.country !== undefined
            ? { country: patch.country.trim().toUpperCase().slice(0, 2) }
            : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
          ...(patch.tier !== undefined ? { tier: patch.tier } : {}),
          ...(patch.marketingOptIn !== undefined ? { marketingOptIn: patch.marketingOptIn } : {}),
        };
        upsertOverlay(CUSTOMERS_KEY, updated);
        return clone(updated);
      },
    },
    payments: {
      async list() {
        return clone(listAdminPayments(getDatabase(), mergedBookings()));
      },
    },
    refunds: {
      async list() {
        return clone(listAdminRefunds(getDatabase(), mergedBookings(), mergedRefunds()));
      },
    },
    invoices: {
      async list() {
        return clone(listAdminInvoices(mergedInvoicesDb()));
      },
      async byId(id) {
        return clone(adminInvoiceDetail(mergedInvoicesDb(), id));
      },
      async create(input) {
        const db = mergedInvoicesDb();
        const now = new Date().toISOString();
        const invoice: Invoice = {
          id: `inv-local-${Date.now().toString(36)}`,
          number: `INV-${21000 + db.invoices.length}`,
          bookingId: input.bookingId,
          customerId: input.customerId,
          amountCents: Math.max(0, Math.round(input.amountCents)),
          status: input.status,
          dueDate: input.dueDate,
          issuedAt: now,
        };
        upsertOverlay(INVOICES_KEY, invoice);
        return clone(invoice);
      },
      async update(id, patch) {
        const db = mergedInvoicesDb();
        const existing = db.invoices.find((invoice) => invoice.id === id);
        if (!existing) throw new Error(`Unknown invoice ${id}`);
        const updated: Invoice = {
          ...existing,
          ...(patch.status !== undefined ? { status: patch.status } : {}),
        };
        upsertOverlay(INVOICES_KEY, updated);
        return clone(updated);
      },
    },
    leads: {
      async list() {
        return clone(listAdminLeads(getDatabase()));
      },
      async byId(id) {
        return clone(adminLeadDetail(getDatabase(), id));
      },
    },
    reviews: {
      async list() {
        const base = listAdminReviews(mergedReviewsDb());
        const patches = readOverlay<AdminReviewPatch>(REVIEWS_KEY);
        const featured = new Set(patches.filter((patch) => patch.featured).map((patch) => patch.id));
        const rows = base.rows.map((row) => ({ ...row, featured: featured.has(row.id) }));
        const pending = rows.filter((row) => row.status === "pending").length;
        const published = rows.filter((row) => row.status === "published").length;
        const average = rows.length ? rows.reduce((sum, row) => sum + row.rating, 0) / rows.length : 0;
        return clone({
          rows,
          filteredTotal: rows.length,
          kpis: { total: rows.length, pending, published, average },
        });
      },
      async moderate(id, status) {
        return patchAdminReview(id, { status });
      },
      async reply(id, reply) {
        const body = reply.trim();
        if (!body) return false;
        return patchAdminReview(id, { operatorReply: body });
      },
      async feature(id, featured) {
        return patchAdminReview(id, { featured });
      },
    },
    support: {
      async list() {
        return clone(listAdminSupport(getDatabase()));
      },
      async byId(id) {
        return clone(adminSupportDetail(getDatabase(), id));
      },
      async reply(id, body) {
        return replyAdminSupport(getDatabase(), id, body);
      },
    },
    suppliers: {
      async list() {
        return clone(listAdminSuppliers(getDatabase()));
      },
      async byId(id) {
        return clone(adminSupplierDetail(getDatabase(), id));
      },
    },
    guides: {
      async list() {
        return clone(listAdminGuides(getDatabase()));
      },
    },
    agents: {
      async list() {
        return clone(listAdminAgents(getDatabase()));
      },
    },
    promotions: {
      async list() {
        return clone(listAdminPromotions(getDatabase()));
      },
      async create(input) {
        const db = getDatabase();
        const now = new Date().toISOString();
        const coupon: Coupon = {
          id: `cpn-local-${Date.now().toString(36)}`,
          code: input.code.trim().toUpperCase(),
          kind: input.kind,
          value: Math.max(0, Math.round(input.value)),
          minSpendCents: Math.max(0, Math.round(input.minSpendCents)),
          maxRedemptions: input.maxRedemptions,
          redemptions: 0,
          startsAt: now,
          endsAt: new Date(Date.now() + 90 * 86_400_000).toISOString(),
          firstBookingOnly: false,
          featured: false,
          active: true,
          description: { en: input.description, fa: input.description },
        };
        db.coupons.push(coupon);
      },
    },
    giftCards: {
      async list() {
        const base = listAdminGiftCards(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminGiftCardRow>(GIFTCARDS_KEY));
        return clone({
          rows,
          filteredTotal: rows.length,
          kpis: {
            total: rows.length,
            active: rows.filter((row) => row.status === "active").length,
            outstandingCents: rows.reduce((sum, row) => sum + row.balanceCents, 0),
          },
        });
      },
      async create(input) {
        const now = new Date().toISOString();
        const card: GiftCard = {
          id: `gc-local-${Date.now().toString(36)}`,
          code: `KRN-GC-${Date.now().toString(36).slice(-5).toUpperCase()}`,
          initialCents: Math.max(0, Math.round(input.initialCents)),
          balanceCents: Math.max(0, Math.round(input.initialCents)),
          design: input.design.trim() || "classic",
          recipientName: input.recipientName.trim(),
          senderName: "Karvan Ops",
          status: "active",
          createdAt: now,
        };
        upsertOverlay(GIFTCARDS_KEY, card);
        return clone(card);
      },
      async update(id, patch) {
        const base = listAdminGiftCards(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminGiftCardRow>(GIFTCARDS_KEY));
        const existing = rows.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown gift card ${id}`);
        const updated: AdminGiftCardRow = {
          ...existing,
          ...(patch.status !== undefined ? { status: patch.status } : {}),
        };
        upsertOverlay(GIFTCARDS_KEY, updated);
        return clone(updated);
      },
    },
    referrals: {
      async list() {
        const base = listAdminReferrals(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminReferralRow>(REFERRALS_KEY));
        return clone({
          rows,
          filteredTotal: rows.length,
          kpis: {
            total: rows.length,
            booked: rows.reduce((sum, row) => sum + row.friendsBooked, 0),
            points: rows.reduce((sum, row) => sum + row.rewardPoints, 0),
          },
        });
      },
      async create(input) {
        const row: AdminReferralRow = {
          id: `ref-local-${Date.now().toString(36)}`,
          referrerName: input.referrerName.trim(),
          code: input.code.trim().toUpperCase(),
          friendsInvited: Math.max(0, Math.round(input.friendsInvited)),
          friendsBooked: Math.max(0, Math.round(input.friendsBooked)),
          rewardPoints: Math.max(0, Math.round(input.rewardPoints)),
        };
        upsertOverlay(REFERRALS_KEY, row);
        return clone(row);
      },
    },
    banners: {
      async list() {
        const base = listAdminBanners(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminBannerRow>(BANNERS_KEY));
        return clone({ rows, filteredTotal: rows.length });
      },
      async create(input) {
        const row: AdminBannerRow = {
          id: `ban-local-${Date.now().toString(36)}`,
          placement: input.placement,
          title: input.title.trim(),
          active: true,
          startsAt: new Date().toISOString(),
          endsAt: input.endsAt,
        };
        upsertOverlay(BANNERS_KEY, row);
        return clone(row);
      },
      async update(id, patch) {
        const base = listAdminBanners(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminBannerRow>(BANNERS_KEY));
        const existing = rows.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown banner ${id}`);
        const updated: AdminBannerRow = {
          ...existing,
          ...(patch.active !== undefined ? { active: patch.active } : {}),
        };
        upsertOverlay(BANNERS_KEY, updated);
        return clone(updated);
      },
    },
    payouts: {
      async list() {
        const base = listAdminPayouts(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminPayoutRow>(PAYOUTS_KEY));
        return clone({
          rows,
          filteredTotal: rows.length,
          kpis: {
            total: rows.length,
            scheduled: rows.filter((row) => row.status === "scheduled").length,
            paidCents: rows
              .filter((row) => row.status === "paid")
              .reduce((sum, row) => sum + row.amountCents, 0),
          },
        });
      },
      async update(id, patch) {
        const base = listAdminPayouts(getDatabase());
        const rows = mergeRows(base.rows, readOverlay<AdminPayoutRow>(PAYOUTS_KEY));
        const existing = rows.find((row) => row.id === id);
        if (!existing) throw new Error(`Unknown payout ${id}`);
        const updated: AdminPayoutRow = {
          ...existing,
          ...(patch.status !== undefined ? { status: patch.status } : {}),
        };
        upsertOverlay(PAYOUTS_KEY, updated);
        return clone(updated);
      },
    },
    financeReports: {
      async report() {
        return clone(
          adminFinanceReport({ ...getDatabase(), bookings: mergedBookings() }),
        );
      },
    },
    content: {
      async journal() {
        return clone(listAdminJournal(getDatabase()));
      },
      async journalPost(id) {
        return clone(adminJournalDetail(getDatabase(), id));
      },
      async pages() {
        return clone(listAdminPages(getDatabase()));
      },
      async faqs() {
        return clone(listAdminFaqs(getDatabase()));
      },
      async media() {
        return clone(listAdminMedia(getDatabase()));
      },
    },
    reports: {
      async hub() {
        return clone(adminReportsHub(getDatabase()));
      },
    },
    settings: {
      async section(key) {
        const saved = readObject<Record<string, AdminSettingsField[]>>(ADMIN_SETTINGS_KEY);
        return clone(adminSettingsSection(key, saved?.[key]));
      },
      async update(key, fields) {
        if (!adminSettingsSection(key)) return null;
        const saved = readObject<Record<string, AdminSettingsField[]>>(ADMIN_SETTINGS_KEY) ?? {};
        saved[key] = fields;
        writeObject(ADMIN_SETTINGS_KEY, saved);
        return clone(adminSettingsSection(key, fields));
      },
    },
  },

  async resetDemoData() {
    bookingsOverlay.clear();
    leadsOverlay.length = 0;
    toursOverlay.clear();
    overlaysLoaded = false;
    clearOverlays();
  },
};

/**
 * The adapter every caller sees: identical API, but each request passes through
 * the simulated 150–600ms delay and the seeded error toggle (brief §3).
 */
export const mockApi = wrapAdapterWithNetwork(mockAdapter);
