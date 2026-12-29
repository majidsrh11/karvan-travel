/**
 * Bookings module view models, computed from the seeded rows.
 *
 * Like the dashboard (brief §11) nothing here is typed by hand: a row joins the
 * booking with its customer, tour and departure, and every filter or total is
 * derived from those rows. Saved views only store filter JSON.
 */
import type { Booking, Invoice, Payment, Refund } from "@/lib/schemas";
import type {
  AdminBookingCalendar,
  AdminBookingCalendarDeparture,
  AdminBookingDetail,
  AdminBookingFilters,
  AdminBookingList,
  AdminBookingOptions,
  AdminBookingRow,
  AdminBookingTimelineEntry,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";
import { isoDate, today } from "./dates";
import { BOOKING_STATUS_ORDER } from "./booking-status";

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

export function toBookingRow(db: MockDatabase, booking: Booking): AdminBookingRow {
  const customer = db.customers.find((row) => row.id === booking.customerId);
  const tour = db.tours.find((row) => row.id === booking.tourId);
  const departure = booking.departureId
    ? (db.departures.find((row) => row.id === booking.departureId) ?? null)
    : null;
  const pax = booking.adults + booking.children + booking.infants;
  return {
    id: booking.id,
    ref: booking.ref,
    status: booking.status,
    customerId: booking.customerId,
    customerName: customer ? `${customer.firstName} ${customer.lastName}` : booking.customerId,
    customerEmail: customer?.email ?? "",
    customerTier: customer?.tier ?? "explorer",
    tourId: booking.tourId,
    tourTitle: tour?.title ?? { en: booking.tourId, fa: booking.tourId },
    tourSlug: tour?.slug ?? "",
    departureId: booking.departureId,
    departureStart: departure?.startDate ?? null,
    departureStatus: departure?.status ?? null,
    adults: booking.adults,
    children: booking.children,
    infants: booking.infants,
    pax,
    totalCents: booking.totalCents,
    paidCents: booking.paidCents,
    balanceCents: Math.max(0, booking.totalCents - booking.paidCents),
    channel: booking.channel,
    couponCode: booking.couponCode,
    paymentMethod: booking.paymentMethod ?? null,
    notes: booking.notes ?? "",
    attachments: booking.attachments ?? [],
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

function paymentState(row: AdminBookingRow): "paid" | "partial" | "unpaid" {
  if (row.totalCents > 0 && row.paidCents >= row.totalCents) return "paid";
  return row.paidCents > 0 ? "partial" : "unpaid";
}

function matchesFilters(row: AdminBookingRow, filters: AdminBookingFilters): boolean {
  if (filters.status && filters.status.length > 0 && !filters.status.includes(row.status)) {
    return false;
  }
  if (filters.channel && filters.channel.length > 0 && !filters.channel.includes(row.channel)) {
    return false;
  }
  if (filters.payment && paymentState(row) !== filters.payment) return false;
  if (filters.tourId && row.tourId !== filters.tourId) return false;
  if (filters.from) {
    if (!row.departureStart || row.departureStart < filters.from) return false;
  }
  if (filters.to) {
    if (!row.departureStart || row.departureStart > filters.to) return false;
  }
  if (filters.search) {
    const needle = filters.search.trim().toLowerCase();
    if (needle) {
      const haystack = [
        row.ref,
        row.customerName,
        row.customerEmail,
        row.tourTitle.en,
        row.tourTitle.fa,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
  }
  return true;
}

export function listAdminBookings(
  db: MockDatabase,
  bookings: Booking[],
  filters: AdminBookingFilters = {},
): AdminBookingList {
  const rows = bookings
    .map((booking) => toBookingRow(db, booking))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const counts = [
    { status: "all" as const, count: rows.length },
    ...BOOKING_STATUS_ORDER.map((status) => ({
      status,
      count: rows.filter((row) => row.status === status).length,
    })),
  ];

  const filtered = rows.filter((row) => matchesFilters(row, filters));
  return {
    rows: filtered,
    counts,
    totalCents: filtered.reduce((sum, row) => sum + row.totalCents, 0),
    filteredTotal: filtered.length,
  };
}

function calendarDeparture(
  db: MockDatabase,
  departureId: string,
  bookings: Booking[],
): AdminBookingCalendarDeparture | null {
  const departure = db.departures.find((row) => row.id === departureId);
  if (!departure) return null;
  const tour = db.tours.find((row) => row.id === departure.tourId);
  const guide = departure.guideId
    ? db.guides.find((row) => row.id === departure.guideId)
    : undefined;
  const linked = bookings.filter(
    (booking) => booking.departureId === departure.id && booking.status !== "cancelled",
  );
  return {
    id: departure.id,
    tourId: departure.tourId,
    tourTitle: tour?.title ?? { en: departure.tourId, fa: departure.tourId },
    startDate: departure.startDate,
    durationDays: tour?.durationDays ?? 1,
    capacity: departure.capacity,
    sold: departure.sold,
    status: departure.status,
    guideName: guide?.name ?? null,
    bookingCount: linked.length,
    revenueCents: linked.reduce((sum, booking) => sum + booking.totalCents, 0),
  };
}

export function adminBookingCalendar(db: MockDatabase, bookings: Booking[]): AdminBookingCalendar {
  const departures = db.departures
    .map((departure) => calendarDeparture(db, departure.id, bookings))
    .filter((row): row is AdminBookingCalendarDeparture => row !== null)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const unscheduled = bookings
    .filter((booking) => booking.departureId === null)
    .map((booking) => toBookingRow(db, booking))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { departures, unscheduled, today: isoDate(today()) };
}

export function adminBookingOptions(db: MockDatabase): AdminBookingOptions {
  return {
    tours: db.tours
      .filter((tour) => tour.published)
      .map((tour) => ({
        id: tour.id,
        slug: tour.slug,
        title: tour.title,
        durationDays: tour.durationDays,
        basePriceCents: tour.basePriceCents,
        childPercent: tour.childPercent,
        infantPercent: tour.infantPercent,
        departures: db.departures
          .filter((departure) => departure.tourId === tour.id)
          .sort((a, b) => a.startDate.localeCompare(b.startDate))
          .map((departure) => ({
            id: departure.id,
            startDate: departure.startDate,
            capacity: departure.capacity,
            sold: departure.sold,
            priceCents: departure.priceCents,
            status: departure.status,
          })),
      })),
    customers: db.customers.map((customer) => ({
      id: customer.id,
      name: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
      tier: customer.tier,
    })),
    today: isoDate(today()),
  };
}

export function adminBookingDetail(
  db: MockDatabase,
  bookings: Booking[],
  refunds: Refund[],
  ref: string,
): AdminBookingDetail | null {
  const booking = bookings.find((row) => row.ref === ref);
  if (!booking) return null;

  const row = toBookingRow(db, booking);
  const tour = db.tours.find((item) => item.id === booking.tourId);
  const customer = db.customers.find((item) => item.id === booking.customerId);
  const departure = booking.departureId
    ? calendarDeparture(db, booking.departureId, bookings)
    : null;

  const payments = db.payments
    .filter((payment) => payment.bookingId === booking.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const bookingRefunds = refunds
    .filter((refund) => refund.bookingId === booking.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const invoices = db.invoices
    .filter((invoice) => invoice.bookingId === booking.id)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));

  const extras = (booking.extraIds ?? [])
    .map((id) => db.extras.find((extra) => extra.id === id))
    .filter((extra): extra is NonNullable<typeof extra> => Boolean(extra))
    .map((extra) => ({ id: extra.id, name: extra.name, priceCents: extra.priceCents }));

  const timeline: AdminBookingTimelineEntry[] = [
    {
      id: `${booking.id}-created`,
      kind: "created",
      at: booking.createdAt,
      amountCents: booking.totalCents,
      detail: null,
    },
    ...payments
      .filter((payment) => payment.status === "succeeded")
      .map((payment: Payment) => ({
        id: payment.id,
        kind: "payment" as const,
        at: payment.createdAt,
        amountCents: payment.amountCents,
        detail: payment.method,
      })),
    ...bookingRefunds.map((refund) => ({
      id: refund.id,
      kind: "refund" as const,
      at: refund.createdAt,
      amountCents: refund.amountCents,
      detail: refund.status,
    })),
    ...invoices.map((invoice: Invoice) => ({
      id: invoice.id,
      kind: "invoice" as const,
      at: invoice.issuedAt,
      amountCents: invoice.amountCents,
      detail: invoice.number,
    })),
  ];
  if (booking.updatedAt !== booking.createdAt) {
    timeline.push({
      id: `${booking.id}-updated`,
      kind: "updated",
      at: booking.updatedAt,
      amountCents: null,
      detail: booking.status,
    });
  }

  return {
    row,
    tour: {
      id: booking.tourId,
      slug: tour?.slug ?? "",
      title: row.tourTitle,
      durationDays: tour?.durationDays ?? 0,
    },
    departure,
    customer: {
      id: row.customerId,
      name: row.customerName,
      email: row.customerEmail,
      phone: customer?.phone ?? "",
      country: customer?.country ?? "",
      tier: row.customerTier,
      ltvCents: customer?.ltvCents ?? 0,
      since: customer?.createdAt ?? booking.createdAt,
    },
    travelers: db.travelers.filter((traveler) => traveler.customerId === booking.customerId),
    payments,
    refunds: bookingRefunds,
    invoices,
    extras,
    timeline: timeline.sort((a, b) => b.at.localeCompare(a.at)),
  };
}

/** Paid share of a departure, used by the calendar tooltips. */
export function departureFill(departure: AdminBookingCalendarDeparture): number {
  return ratio(departure.sold, departure.capacity);
}
