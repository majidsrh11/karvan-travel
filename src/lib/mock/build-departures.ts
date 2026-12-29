/**
 * Departures module view models, computed from the seeded rows.
 *
 * A departure joins its tour, destination and guide, and every seat count is
 * derived from the departure itself plus the bookings that ride on it — the
 * console never types a number by hand (same rule as the dashboard, brief §11).
 */
import type { Booking, Departure, DepartureStatus } from "@/lib/schemas";
import type {
  AdminDepartureCalendar,
  AdminDepartureDetail,
  AdminDepartureFilters,
  AdminDepartureList,
  AdminDepartureOptions,
  AdminDeparturePassenger,
  AdminDepartureRow,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";
import { addDays, isoDate, today } from "./dates";

const DEPARTURE_STATUSES: DepartureStatus[] = [
  "guaranteed",
  "few-seats",
  "sold-out",
  "waitlist",
  "on-request",
];

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

function addDaysISO(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return isoDate(addDays(new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1)), days));
}

function activeBookings(bookings: Booking[], departureId: string): Booking[] {
  return bookings.filter(
    (booking) => booking.departureId === departureId && booking.status !== "cancelled",
  );
}

function paxOf(booking: Booking): number {
  return booking.adults + booking.children + booking.infants;
}

export function toDepartureRow(
  db: MockDatabase,
  departure: Departure,
  bookings: Booking[],
): AdminDepartureRow {
  const tour = db.tours.find((row) => row.id === departure.tourId);
  const destination = tour ? db.destinations.find((row) => row.id === tour.destinationId) : undefined;
  const guide = departure.guideId
    ? db.guides.find((row) => row.id === departure.guideId)
    : undefined;
  const linked = activeBookings(bookings, departure.id);
  const sold = departure.sold;
  const held = departure.held;
  const remaining = Math.max(0, departure.capacity - sold - held);

  return {
    id: departure.id,
    tourId: departure.tourId,
    tourSlug: tour?.slug ?? "",
    tourTitle: tour?.title ?? { en: departure.tourId, fa: departure.tourId },
    destinationId: destination?.id ?? "",
    destinationName: destination?.name ?? { en: "", fa: "" },
    startDate: departure.startDate,
    endDate: addDaysISO(departure.startDate, (tour?.durationDays ?? 1) - 1),
    durationDays: tour?.durationDays ?? 1,
    capacity: departure.capacity,
    sold,
    held,
    waitlist: departure.waitlist,
    remaining,
    fillPercent: ratio(sold, departure.capacity),
    status: departure.status,
    guideId: departure.guideId,
    guideName: guide?.name ?? null,
    bookingCount: linked.length,
    paxCount: linked.reduce((sum, booking) => sum + paxOf(booking), 0),
    revenueCents: linked.reduce((sum, booking) => sum + booking.totalCents, 0),
    priceCents: departure.priceCents ?? tour?.basePriceCents ?? 0,
    priceIsOverride: departure.priceCents !== null,
  };
}

function capacityState(row: AdminDepartureRow): "open" | "few" | "full" {
  if (row.remaining === 0) return "full";
  return row.remaining <= 3 ? "few" : "open";
}

function matchesFilters(row: AdminDepartureRow, filters: AdminDepartureFilters): boolean {
  if (filters.status && filters.status.length > 0 && !filters.status.includes(row.status)) {
    return false;
  }
  if (filters.tourId && row.tourId !== filters.tourId) return false;
  if (filters.capacity && capacityState(row) !== filters.capacity) return false;
  if (filters.from && row.startDate < filters.from) return false;
  if (filters.to && row.startDate > filters.to) return false;
  if (filters.search) {
    const needle = filters.search.trim().toLowerCase();
    if (needle) {
      const haystack = [
        row.id,
        row.tourTitle.en,
        row.tourTitle.fa,
        row.destinationName.en,
        row.destinationName.fa,
        row.guideName ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
  }
  return true;
}

export function listAdminDepartures(
  db: MockDatabase,
  bookings: Booking[],
  filters: AdminDepartureFilters = {},
): AdminDepartureList {
  const rows = db.departures
    .map((departure) => toDepartureRow(db, departure, bookings))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const counts = [
    { status: "all" as const, count: rows.length },
    ...DEPARTURE_STATUSES.map((status) => ({
      status,
      count: rows.filter((row) => row.status === status).length,
    })),
  ];

  const filtered = rows.filter((row) => matchesFilters(row, filters));
  return {
    rows: filtered,
    counts,
    filteredTotal: filtered.length,
    capacityTotal: filtered.reduce((sum, row) => sum + row.capacity, 0),
    soldTotal: filtered.reduce((sum, row) => sum + row.sold, 0),
    revenueCents: filtered.reduce((sum, row) => sum + row.revenueCents, 0),
  };
}

export function adminDepartureCalendar(
  db: MockDatabase,
  bookings: Booking[],
): AdminDepartureCalendar {
  const departures = db.departures
    .map((departure) => toDepartureRow(db, departure, bookings))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return { departures, today: isoDate(today()) };
}

export function adminDepartureOptions(db: MockDatabase): AdminDepartureOptions {
  return {
    tours: db.tours
      .map((tour) => ({
        id: tour.id,
        title: tour.title,
        durationDays: tour.durationDays,
        basePriceCents: tour.basePriceCents,
      }))
      .sort((a, b) => a.title.en.localeCompare(b.title.en)),
    guides: db.guides
      .map((guide) => ({ id: guide.id, name: guide.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    today: isoDate(today()),
  };
}

/**
 * One row per person, so the manifest can show a missing passport record
 * instead of quietly counting the party size only.
 */
function buildPassengers(
  db: MockDatabase,
  bookings: Booking[],
  departureId: string,
): AdminDeparturePassenger[] {
  const passengers: AdminDeparturePassenger[] = [];

  for (const booking of activeBookings(bookings, departureId)) {
    const customer = db.customers.find((row) => row.id === booking.customerId);
    const travelers = db.travelers.filter((row) => row.customerId === booking.customerId);
    const adults = travelers.filter((row) => row.relationship !== "child");
    const children = travelers.filter((row) => row.relationship === "child");
    const customerName = customer ? `${customer.firstName} ${customer.lastName}` : booking.customerId;

    const slots: { kind: AdminDeparturePassenger["kind"]; count: number }[] = [
      { kind: "adult", count: booking.adults },
      { kind: "child", count: booking.children },
      { kind: "infant", count: booking.infants },
    ];
    let slot = 0;

    for (const { kind, count } of slots) {
      for (let index = 0; index < count; index += 1) {
        const traveler = kind === "adult" ? adults[slot] : kind === "child" ? children[slot] : undefined;
        if (traveler) slot += 1;
        passengers.push({
          id: `${booking.id}-${kind}-${index}`,
          name: traveler ? `${traveler.firstName} ${traveler.lastName}` : customerName,
          kind,
          bookingId: booking.id,
          bookingRef: booking.ref,
          customerName,
          status: booking.status,
          nationality: traveler?.nationality ?? null,
          passportLast4: traveler?.passportLast4 ?? null,
          passportExpiry: traveler?.passportExpiry ?? null,
          dietary: traveler?.dietary ?? null,
          missing: !traveler,
        });
      }
    }
  }

  return passengers.sort((a, b) => a.name.localeCompare(b.name));
}

export function adminDepartureDetail(
  db: MockDatabase,
  bookings: Booking[],
  id: string,
): AdminDepartureDetail | null {
  const departure = db.departures.find((row) => row.id === id);
  if (!departure) return null;

  const row = toDepartureRow(db, departure, bookings);
  const tour = db.tours.find((item) => item.id === departure.tourId);
  const destination = tour ? db.destinations.find((item) => item.id === tour.destinationId) : undefined;
  const guide = departure.guideId
    ? db.guides.find((item) => item.id === departure.guideId)
    : undefined;
  const linked = activeBookings(bookings, departure.id);
  const passengers = buildPassengers(db, bookings, departure.id);

  return {
    row,
    tour: {
      id: departure.tourId,
      slug: tour?.slug ?? "",
      title: row.tourTitle,
      durationDays: tour?.durationDays ?? 1,
    },
    destination: destination
      ? { id: destination.id, name: destination.name, countryCode: destination.countryCode }
      : null,
    guide: guide
      ? { id: guide.id, name: guide.name, languages: guide.languages, rating: guide.rating }
      : null,
    passengers,
    bookings: linked
      .map((booking) => {
        const customer = db.customers.find((item) => item.id === booking.customerId);
        return {
          id: booking.id,
          ref: booking.ref,
          customerName: customer
            ? `${customer.firstName} ${customer.lastName}`
            : booking.customerId,
          pax: paxOf(booking),
          status: booking.status,
          totalCents: booking.totalCents,
        };
      })
      .sort((a, b) => a.ref.localeCompare(b.ref)),
    party: {
      adults: passengers.filter((passenger) => passenger.kind === "adult").length,
      children: passengers.filter((passenger) => passenger.kind === "child").length,
      infants: passengers.filter((passenger) => passenger.kind === "infant").length,
    },
  };
}
