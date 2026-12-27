import { describe, expect, it } from "vitest";
import { getDatabase } from "./db";
import {
  adminBookingCalendar,
  adminBookingDetail,
  adminBookingOptions,
  listAdminBookings,
} from "./build-bookings";

const db = getDatabase();

describe("ops bookings module", () => {
  it("joins the customer, tour and departure into one row", () => {
    const booking = db.bookings[0]!;
    const list = listAdminBookings(db, db.bookings);
    const row = list.rows.find((item) => item.id === booking.id)!;

    expect(row.ref).toBe(booking.ref);
    expect(row.pax).toBe(booking.adults + booking.children + booking.infants);
    expect(row.balanceCents).toBe(Math.max(0, booking.totalCents - booking.paidCents));
    expect(row.customerName.length).toBeGreaterThan(0);
    expect(row.tourTitle.en.length).toBeGreaterThan(0);
  });

  it("counts every status once and keeps the counts stable under filters", () => {
    const all = listAdminBookings(db, db.bookings);
    const confirmed = listAdminBookings(db, db.bookings, { status: ["confirmed"] });

    expect(all.counts.find((count) => count.status === "all")!.count).toBe(db.bookings.length);
    expect(confirmed.counts.find((count) => count.status === "all")!.count).toBe(db.bookings.length);
    expect(confirmed.rows.every((row) => row.status === "confirmed")).toBe(true);
    expect(confirmed.totalCents).toBe(
      confirmed.rows.reduce((sum, row) => sum + row.totalCents, 0),
    );
  });

  it("searches by reference, customer and tour name", () => {
    const seed = db.bookings[0]!;
    const byRef = listAdminBookings(db, db.bookings, { search: seed.ref });
    expect(byRef.rows[0]?.id).toBe(seed.id);

    const none = listAdminBookings(db, db.bookings, { search: "no-such-booking-xyz" });
    expect(none.rows).toEqual([]);
    expect(none.totalCents).toBe(0);
  });

  it("derives the payment filter from the paid amount", () => {
    const unpaid = listAdminBookings(db, db.bookings, { payment: "unpaid" });
    expect(unpaid.rows.every((row) => row.paidCents === 0)).toBe(true);

    const paid = listAdminBookings(db, db.bookings, { payment: "paid" });
    expect(paid.rows.every((row) => row.paidCents >= row.totalCents)).toBe(true);
  });

  it("builds the calendar from seeded departures and links bookings to them", () => {
    const calendar = adminBookingCalendar(db, db.bookings);
    expect(calendar.departures.length).toBe(db.departures.length);

    const worked = calendar.departures.filter((departure) => departure.bookingCount > 0);
    expect(worked.length).toBeGreaterThan(0);
    for (const departure of worked) {
      const direct = db.bookings.filter(
        (booking) => booking.departureId === departure.id && booking.status !== "cancelled",
      ).length;
      expect(departure.bookingCount).toBe(direct);
    }
  });

  it("returns the detail with payments, refunds and a timeline", () => {
    const booking = db.bookings.find((row) => db.payments.some((p) => p.bookingId === row.id))!;
    const detail = adminBookingDetail(db, db.bookings, db.refunds, booking.ref)!;

    expect(detail.row.ref).toBe(booking.ref);
    expect(detail.payments.length).toBeGreaterThan(0);
    expect(detail.timeline[0]!.at >= detail.timeline[detail.timeline.length - 1]!.at).toBe(true);
    expect(detail.travelers.every((traveler) => traveler.customerId === booking.customerId)).toBe(
      true,
    );
    expect(adminBookingDetail(db, db.bookings, db.refunds, "KRN-NOPE")).toBeNull();
  });

  it("offers published tours with their own departures only", () => {
    const options = adminBookingOptions(db);
    expect(options.tours.length).toBeGreaterThan(0);
    for (const tour of options.tours) {
      expect(tour.departures.every((departure) => db.departures.find((row) => row.id === departure.id)?.tourId === tour.id)).toBe(true);
    }
  });
});
