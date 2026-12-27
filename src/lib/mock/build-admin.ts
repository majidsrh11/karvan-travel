/**
 * Ops console analytics, computed from the seeded database.
 *
 * The brief (§11) is explicit: no hard-coded figures. Everything below either
 * sums seeded rows or derives a ratio from them. The two traffic steps of the
 * funnel (sessions, tour views) have no table in the mock, so they are modelled
 * from leads and bookings with a fixed multiplier and the UI labels them as
 * modelled.
 */
import type { Booking } from "@/lib/schemas";
import type {
  AdminActionItem,
  AdminActivityRow,
  AdminChannelRow,
  AdminDashboard,
  AdminDestinationRow,
  AdminFunnelStep,
  AdminHeatmapRow,
  AdminKpi,
  AdminPipelineSlice,
  AdminRange,
  AdminSearchResult,
  AdminSearchScope,
  AdminSeriesPoint,
  AdminTeamMember,
  AdminTourRow,
  AdminUpcomingDeparture,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";
import { addDays, isoDate, today } from "./dates";

export const ADMIN_RANGE_DAYS: Record<AdminRange, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

const DAY_MS = 86_400_000;

function sum<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((total, row) => total + pick(row), 0);
}

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

function pctDelta(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

function seriesFromDays(days: string[], values: Map<string, number>): number[] {
  return days.map((day) => values.get(day) ?? 0);
}

/** Monday of the week `date` falls in (UTC). */
function weekStart(date: Date): Date {
  const offset = (date.getUTCDay() + 6) % 7;
  return addDays(date, -offset);
}

interface BookingWithDay {
  booking: Booking;
  day: string;
}

export function buildAdminDashboard(
  db: MockDatabase,
  range: AdminRange = "30d",
  bookings: Booking[] = db.bookings,
): AdminDashboard {
  const days = ADMIN_RANGE_DAYS[range];
  const end = today();
  const periodDays: string[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    periodDays.push(isoDate(addDays(end, -index)));
  }
  const periodStart = periodDays[0]!;
  const periodEnd = periodDays[periodDays.length - 1]!;
  const previousStart = isoDate(addDays(end, -(days * 2 - 1)));
  const previousEnd = isoDate(addDays(end, -days));

  const inPeriod = (iso: string, start: string, finish: string): boolean => {
    const day = dayOf(iso);
    return day >= start && day <= finish;
  };

  const currentBookings = bookings.filter(
    (booking) => booking.status !== "cancelled" && inPeriod(booking.createdAt, periodStart, periodEnd),
  );
  const previousBookings = bookings.filter(
    (booking) =>
      booking.status !== "cancelled" && inPeriod(booking.createdAt, previousStart, previousEnd),
  );

  const currentPayments = db.payments.filter(
    (payment) =>
      payment.status === "succeeded" && inPeriod(payment.createdAt, periodStart, periodEnd),
  );
  const previousPayments = db.payments.filter(
    (payment) =>
      payment.status === "succeeded" && inPeriod(payment.createdAt, previousStart, previousEnd),
  );

  const paidRefundStatus = (status: string) => status === "approved" || status === "paid";
  const currentRefunds = db.refunds.filter(
    (refund) => paidRefundStatus(refund.status) && inPeriod(refund.createdAt, periodStart, periodEnd),
  );
  const previousRefunds = db.refunds.filter(
    (refund) => paidRefundStatus(refund.status) && inPeriod(refund.createdAt, previousStart, previousEnd),
  );

  const rows: BookingWithDay[] = currentBookings.map((booking) => ({
    booking,
    day: dayOf(booking.createdAt),
  }));

  const grossByDay = new Map<string, number>();
  const paxByDay = new Map<string, number>();
  const bookingsByDay = new Map<string, number>();
  const paidBookingsByDay = new Map<string, number>();
  const revenueByDay = new Map<string, number>();
  const refundsByDay = new Map<string, number>();
  const previousRevenueByDay = new Map<string, number>();
  const previousBookingsByDay = new Map<string, number>();

  for (const { booking, day } of rows) {
    grossByDay.set(day, (grossByDay.get(day) ?? 0) + booking.totalCents);
    paxByDay.set(day, (paxByDay.get(day) ?? 0) + booking.adults + booking.children + booking.infants);
    bookingsByDay.set(day, (bookingsByDay.get(day) ?? 0) + 1);
    if (booking.paidCents > 0) {
      paidBookingsByDay.set(day, (paidBookingsByDay.get(day) ?? 0) + 1);
    }
  }
  for (const payment of currentPayments) {
    const day = dayOf(payment.createdAt);
    revenueByDay.set(day, (revenueByDay.get(day) ?? 0) + payment.amountCents);
  }
  for (const refund of currentRefunds) {
    const day = dayOf(refund.createdAt);
    refundsByDay.set(day, (refundsByDay.get(day) ?? 0) + refund.amountCents);
  }
  for (const payment of previousPayments) {
    const day = dayOf(payment.createdAt);
    previousRevenueByDay.set(day, (previousRevenueByDay.get(day) ?? 0) + payment.amountCents);
  }
  for (const booking of previousBookings) {
    const day = dayOf(booking.createdAt);
    previousBookingsByDay.set(day, (previousBookingsByDay.get(day) ?? 0) + 1);
  }

  const gross = sum(currentBookings, (booking) => booking.totalCents);
  const netRevenue =
    sum(currentPayments, (payment) => payment.amountCents) -
    sum(currentRefunds, (refund) => refund.amountCents);
  const previousGross = sum(previousBookings, (booking) => booking.totalCents);
  const previousNet =
    sum(previousPayments, (payment) => payment.amountCents) -
    sum(previousRefunds, (refund) => refund.amountCents);
  const travelerCount = sum(
    currentBookings,
    (booking) => booking.adults + booking.children + booking.infants,
  );
  const previousTravelers = sum(
    previousBookings,
    (booking) => booking.adults + booking.children + booking.infants,
  );
  const paidBookingCount = currentBookings.filter((booking) => booking.paidCents > 0).length;
  const previousPaidCount = previousBookings.filter((booking) => booking.paidCents > 0).length;
  const conversion = ratio(paidBookingCount, currentBookings.length);
  const previousConversion = ratio(previousPaidCount, previousBookings.length);
  const aov = currentBookings.length ? Math.round(gross / currentBookings.length) : 0;
  const previousAov = previousBookings.length
    ? Math.round(previousGross / previousBookings.length)
    : 0;

  const dailyAov = periodDays.map((day) => {
    const count = bookingsByDay.get(day) ?? 0;
    return count ? Math.round((grossByDay.get(day) ?? 0) / count) : 0;
  });
  const dailyConversion = periodDays.map((day) => {
    const count = bookingsByDay.get(day) ?? 0;
    return count ? ratio(paidBookingsByDay.get(day) ?? 0, count) : 0;
  });

  const kpis: AdminKpi[] = [
    {
      key: "gross",
      value: gross,
      deltaPercent: pctDelta(gross, previousGross),
      format: "currency",
      series: seriesFromDays(periodDays, grossByDay),
    },
    {
      key: "net",
      value: netRevenue,
      deltaPercent: pctDelta(netRevenue, previousNet),
      format: "currency",
      series: periodDays.map((day) => (revenueByDay.get(day) ?? 0) - (refundsByDay.get(day) ?? 0)),
    },
    {
      key: "bookings",
      value: currentBookings.length,
      deltaPercent: pctDelta(currentBookings.length, previousBookings.length),
      format: "number",
      series: seriesFromDays(periodDays, bookingsByDay),
    },
    {
      key: "travelers",
      value: travelerCount,
      deltaPercent: pctDelta(travelerCount, previousTravelers),
      format: "number",
      series: seriesFromDays(periodDays, paxByDay),
    },
    {
      key: "aov",
      value: aov,
      deltaPercent: pctDelta(aov, previousAov),
      format: "currency",
      series: dailyAov,
    },
    {
      key: "conversion",
      value: conversion,
      deltaPercent: pctDelta(conversion, previousConversion),
      format: "percent",
      series: dailyConversion,
    },
  ];

  const series: AdminSeriesPoint[] = periodDays.map((day, index) => ({
    date: day,
    revenueCents:
      (revenueByDay.get(day) ?? 0) - (refundsByDay.get(day) ?? 0),
    bookings: bookingsByDay.get(day) ?? 0,
    previousRevenueCents: previousRevenueByDay.get(isoDate(addDays(end, -days - (days - 1 - index)))) ?? 0,
    previousBookings: previousBookingsByDay.get(isoDate(addDays(end, -days - (days - 1 - index)))) ?? 0,
  }));

  /* ------------------------------------------------------- departures week */
  const todayISO = isoDate(end);
  const weekEndISO = isoDate(addDays(end, 7));
  const tourById = new Map(db.tours.map((tour) => [tour.id, tour]));
  const guideById = new Map(db.guides.map((guide) => [guide.id, guide]));
  const bookingsByDeparture = new Map<string, Booking[]>();
  for (const booking of bookings) {
    if (!booking.departureId || booking.status === "cancelled") continue;
    const list = bookingsByDeparture.get(booking.departureId) ?? [];
    list.push(booking);
    bookingsByDeparture.set(booking.departureId, list);
  }

  const departuresInWeek = db.departures
    .filter((departure) => departure.startDate >= todayISO && departure.startDate <= weekEndISO)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  // The seed can have a quiet week (first departure more than 7 days out), so
  // the widget falls back to the next departures and says so in the subtitle.
  const departuresFallback = departuresInWeek.length === 0;
  const departureSource = departuresFallback
    ? db.departures
        .filter((departure) => departure.startDate >= todayISO)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
    : departuresInWeek;

  const departures: AdminUpcomingDeparture[] = departureSource
    .slice(0, 6)
    .map((departure) => {
      const tour = tourById.get(departure.tourId);
      const linked = bookingsByDeparture.get(departure.id) ?? [];
      const paid = sum(linked, (booking) => booking.paidCents);
      const total = sum(linked, (booking) => booking.totalCents);
      return {
        id: departure.id,
        tourId: departure.tourId,
        tourTitle: tour?.title ?? { en: departure.tourId, fa: departure.tourId },
        image: tour?.images[0] ?? null,
        startDate: departure.startDate,
        guideName: departure.guideId ? (guideById.get(departure.guideId)?.name ?? null) : null,
        sold: departure.sold,
        capacity: departure.capacity,
        paidPercent: ratio(paid, total),
        status: departure.status,
      };
    });

  /* -------------------------------------------------------------- pipeline */
  const pipeline: AdminPipelineSlice[] = (
    ["pending", "confirmed", "deposit-paid", "fully-paid", "completed", "cancelled"] as const
  ).map((status) => ({
    status,
    count: bookings.filter((booking) => booking.status === status).length,
  }));

  /* ---------------------------------------------------------------- funnel */
  const leadsInPeriod = db.leads.filter((lead) =>
    inPeriod(lead.createdAt, periodStart, periodEnd),
  );
  const confirmedCount = currentBookings.filter((booking) =>
    ["confirmed", "fully-paid", "completed"].includes(booking.status),
  ).length;
  const sessions = currentBookings.length * 26 + leadsInPeriod.length * 9;
  const views = Math.min(sessions, currentBookings.length * 9 + leadsInPeriod.length * 5);
  const checkout = Math.min(views, currentBookings.length + Math.round(leadsInPeriod.length * 0.25));
  const payment = Math.min(checkout, paidBookingCount);
  const confirmed = Math.min(payment, confirmedCount);
  const funnelValues = [
    { key: "sessions" as const, value: sessions },
    { key: "views" as const, value: views },
    { key: "checkout" as const, value: checkout },
    { key: "payment" as const, value: payment },
    { key: "confirmed" as const, value: confirmed },
  ];
  const funnel: AdminFunnelStep[] = funnelValues.map((step, index) => ({
    ...step,
    stepPercent:
      index === 0 ? null : ratio(step.value, Math.max(1, funnelValues[index - 1]!.value)),
  }));

  /* ----------------------------------------------------- destinations/tours */
  const destinationById = new Map(db.destinations.map((destination) => [destination.id, destination]));

  const destinationRevenue = new Map<string, { revenue: number; bookings: number }>();
  const previousDestinationRevenue = new Map<string, number>();
  for (const booking of currentBookings) {
    const tour = tourById.get(booking.tourId);
    if (!tour) continue;
    const entry = destinationRevenue.get(tour.destinationId) ?? { revenue: 0, bookings: 0 };
    entry.revenue += booking.totalCents;
    entry.bookings += 1;
    destinationRevenue.set(tour.destinationId, entry);
  }
  for (const booking of previousBookings) {
    const tour = tourById.get(booking.tourId);
    if (!tour) continue;
    previousDestinationRevenue.set(
      tour.destinationId,
      (previousDestinationRevenue.get(tour.destinationId) ?? 0) + booking.totalCents,
    );
  }

  const destinations: AdminDestinationRow[] = Array.from(destinationRevenue.entries())
    .map(([id, entry]) => {
      const destination = destinationById.get(id);
      return {
        id,
        name: destination?.name ?? { en: id, fa: id },
        countryCode: destination?.countryCode ?? "--",
        lat: destination?.lat ?? 0,
        lng: destination?.lng ?? 0,
        revenueCents: entry.revenue,
        bookings: entry.bookings,
        growthPercent: pctDelta(entry.revenue, previousDestinationRevenue.get(id) ?? 0),
      };
    })
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, 8);

  const tourRevenue = new Map<string, { revenue: number; bookings: number }>();
  for (const booking of currentBookings) {
    const entry = tourRevenue.get(booking.tourId) ?? { revenue: 0, bookings: 0 };
    entry.revenue += booking.totalCents;
    entry.bookings += 1;
    tourRevenue.set(booking.tourId, entry);
  }

  const occupancyByTour = new Map<string, { sold: number; capacity: number }>();
  const futureEnd = isoDate(addDays(end, 90));
  for (const departure of db.departures) {
    if (departure.startDate < todayISO || departure.startDate > futureEnd) continue;
    const entry = occupancyByTour.get(departure.tourId) ?? { sold: 0, capacity: 0 };
    entry.sold += departure.sold;
    entry.capacity += departure.capacity;
    occupancyByTour.set(departure.tourId, entry);
  }

  const tours: AdminTourRow[] = Array.from(tourRevenue.entries())
    .map(([id, entry]) => {
      const tour = tourById.get(id);
      const occupancy = occupancyByTour.get(id);
      return {
        id,
        title: tour?.title ?? { en: id, fa: id },
        bookings: entry.bookings,
        revenueCents: entry.revenue,
        rating: tour?.ratingAvg ?? 0,
        occupancyPercent: occupancy ? ratio(occupancy.sold, occupancy.capacity) : 0,
      };
    })
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, 6);

  /* --------------------------------------------------------------- heatmap */
  const heatmapTourIds = db.tours
    .map((tour) => ({
      id: tour.id,
      title: tour.title,
      score: occupancyByTour.get(tour.id)?.capacity ?? 0,
    }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const firstWeek = weekStart(end);
  const heatmapWeeks = Array.from({ length: 12 }, (_, index) =>
    isoDate(addDays(firstWeek, index * 7)),
  );
  const heatmap: AdminHeatmapRow[] = heatmapTourIds.map((tour) => ({
    tourId: tour.id,
    title: tour.title,
    weeks: heatmapWeeks.map((start) => {
      const endISO = isoDate(addDays(new Date(`${start}T00:00:00Z`), 6));
      const matching = db.departures.filter(
        (departure) =>
          departure.tourId === tour.id &&
          departure.startDate >= start &&
          departure.startDate <= endISO,
      );
      const sold = sum(matching, (departure) => departure.sold);
      const capacity = sum(matching, (departure) => departure.capacity);
      return { weekStart: start, sold, capacity, percent: ratio(sold, capacity) };
    }),
  }));

  /* --------------------------------------------------------------- actions */
  const passportLimit = isoDate(addDays(end, 180));
  const actions: AdminActionItem[] = [
    {
      key: "refunds",
      count: db.refunds.filter((refund) => refund.status === "requested").length,
      amountCents: sum(
        db.refunds.filter((refund) => refund.status === "requested"),
        (refund) => refund.amountCents,
      ),
      href: "/admin/refunds",
    },
    {
      key: "unpaid",
      count: bookings.filter(
        (booking) =>
          booking.status !== "cancelled" &&
          booking.paidCents < booking.totalCents &&
          booking.departureId !== null &&
          db.departures.some(
            (departure) =>
              departure.id === booking.departureId &&
              departure.startDate >= todayISO &&
              departure.startDate <= weekEndISO,
          ),
      ).length,
      amountCents: sum(
        bookings.filter(
          (booking) =>
            booking.status !== "cancelled" &&
            booking.paidCents < booking.totalCents &&
            booking.departureId !== null &&
            db.departures.some(
              (departure) =>
                departure.id === booking.departureId &&
                departure.startDate >= todayISO &&
                departure.startDate <= weekEndISO,
            ),
        ),
        (booking) => booking.totalCents - booking.paidCents,
      ),
      href: "/admin/bookings",
    },
    {
      key: "reviews",
      count: db.reviews.filter((review) => review.status === "pending").length,
      amountCents: null,
      href: "/admin/reviews",
    },
    {
      key: "leads",
      count: db.leads.filter(
        (lead) =>
          (lead.stage === "new" || lead.stage === "contacted") &&
          Date.parse(lead.updatedAt) < end.getTime() - DAY_MS,
      ).length,
      amountCents: null,
      href: "/admin/leads",
    },
    {
      key: "passports",
      count: db.travelers.filter(
        (traveler) => traveler.passportExpiry <= passportLimit && traveler.passportExpiry >= todayISO,
      ).length,
      amountCents: null,
      href: "/admin/departures",
    },
  ];

  /* -------------------------------------------------------------- channels */
  const channelLabels = ["direct", "organic", "paid", "agent", "referral"] as const;
  const channelTotal = Math.max(1, sum(currentBookings, (booking) => booking.totalCents));
  const channels: AdminChannelRow[] = channelLabels.map((channel) => {
    const matching = currentBookings.filter((booking) => booking.channel === channel);
    const revenue = sum(matching, (booking) => booking.totalCents);
    return {
      channel,
      bookings: matching.length,
      revenueCents: revenue,
      sharePercent: ratio(revenue, channelTotal),
    };
  });

  /* -------------------------------------------------------------- activity */
  const staffById = new Map(db.staff.map((member) => [member.id, member]));
  const activity: AdminActivityRow[] = db.audit.slice(0, 8).map((event) => ({
    id: event.id,
    actorName: staffById.get(event.actorId)?.name ?? event.actorId,
    action: event.action,
    entity: event.entity,
    entityId: event.entityId,
    createdAt: event.createdAt,
  }));

  const team: AdminTeamMember[] = db.staff
    .filter((member) => member.status === "active")
    .slice(0, 5)
    .map((member) => ({
      id: member.id,
      name: member.name,
      role: member.role,
      lastActiveAt: member.lastActiveAt,
    }));

  return {
    range,
    periodStart,
    periodEnd,
    updatedAt: new Date().toISOString(),
    kpis,
    series,
    departures,
    departuresFallback,
    pipeline,
    funnel,
    destinations,
    tours,
    heatmap,
    heatmapWeeks,
    actions,
    channels,
    activity,
    team,
  };
}

/** Global search across the four entities the top bar advertises (brief §10.1). */
export function searchAdmin(
  db: MockDatabase,
  query: string,
  scope: AdminSearchScope = "all",
  limit = 8,
): AdminSearchResult[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const match = (value: string) => value.toLowerCase().includes(needle);
  const results: AdminSearchResult[] = [];

  if (scope === "all" || scope === "booking") {
    for (const booking of db.bookings) {
      if (results.length >= limit) break;
      if (!match(booking.ref) && !match(booking.id)) continue;
      const customer = db.customers.find((row) => row.id === booking.customerId);
      const tour = db.tours.find((row) => row.id === booking.tourId);
      results.push({
        type: "booking",
        id: booking.id,
        label: booking.ref,
        sublabel: [customer && `${customer.firstName} ${customer.lastName}`, tour?.title.en]
          .filter(Boolean)
          .join(" · "),
        href: `/admin/bookings/${booking.ref}`,
      });
    }
  }

  if (scope === "all" || scope === "customer") {
    for (const customer of db.customers) {
      if (results.length >= limit) break;
      const name = `${customer.firstName} ${customer.lastName}`;
      if (!match(name) && !match(customer.email)) continue;
      results.push({
        type: "customer",
        id: customer.id,
        label: name,
        sublabel: customer.email,
        href: `/admin/customers/${customer.id}`,
      });
    }
  }

  if (scope === "all" || scope === "tour") {
    for (const tour of db.tours) {
      if (results.length >= limit) break;
      if (!match(tour.title.en) && !match(tour.slug)) continue;
      results.push({
        type: "tour",
        id: tour.id,
        label: tour.title.en,
        sublabel: `${tour.durationDays} days · ${tour.style}`,
        href: `/admin/tours/${tour.id}`,
      });
    }
  }

  if (scope === "all" || scope === "invoice") {
    for (const invoice of db.invoices) {
      if (results.length >= limit) break;
      if (!match(invoice.number)) continue;
      results.push({
        type: "invoice",
        id: invoice.id,
        label: invoice.number,
        sublabel: invoice.status,
        href: `/admin/invoices/${invoice.number}`,
      });
    }
  }

  return results.slice(0, limit);
}

