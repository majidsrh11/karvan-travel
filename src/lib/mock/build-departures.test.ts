import { describe, expect, it } from "vitest";
import { getDatabase } from "./db";
import {
  adminDepartureCalendar,
  adminDepartureDetail,
  adminDepartureOptions,
  listAdminDepartures,
} from "./build-departures";

const db = getDatabase();

describe("ops departures module", () => {
  it("joins the tour, destination and guide into one row", () => {
    const departure = db.departures[0]!;
    const list = listAdminDepartures(db, db.bookings);
    const row = list.rows.find((item) => item.id === departure.id)!;
    const tour = db.tours.find((item) => item.id === departure.tourId)!;
    const destination = db.destinations.find((item) => item.id === tour.destinationId)!;

    expect(row.tourId).toBe(departure.tourId);
    expect(row.tourSlug).toBe(tour.slug);
    expect(row.tourTitle.en).toBe(tour.title.en);
    expect(row.destinationId).toBe(destination.id);
    expect(row.destinationName.en).toBe(destination.name.en);
    expect(row.durationDays).toBe(tour.durationDays);
  });

  it("derives the end date from the tour duration", () => {
    for (const row of listAdminDepartures(db, db.bookings).rows) {
      const start = new Date(`${row.startDate}T00:00:00Z`).getTime();
      const end = new Date(`${row.endDate}T00:00:00Z`).getTime();
      expect(Math.round((end - start) / 86_400_000)).toBe(row.durationDays - 1);
    }
  });

  it("counts every status once and keeps the counts stable under filters", () => {
    const all = listAdminDepartures(db, db.bookings);
    const guaranteed = listAdminDepartures(db, db.bookings, { status: ["guaranteed"] });

    expect(all.counts.find((count) => count.status === "all")!.count).toBe(db.departures.length);
    expect(guaranteed.counts.find((count) => count.status === "all")!.count).toBe(
      db.departures.length,
    );
    expect(guaranteed.rows.every((row) => row.status === "guaranteed")).toBe(true);
    expect(guaranteed.revenueCents).toBe(
      guaranteed.rows.reduce((sum, row) => sum + row.revenueCents, 0),
    );
  });

  it("filters by capacity state", () => {
    const full = listAdminDepartures(db, db.bookings, { capacity: "full" });
    expect(full.rows.every((row) => row.remaining === 0)).toBe(true);

    const few = listAdminDepartures(db, db.bookings, { capacity: "few" });
    expect(few.rows.every((row) => row.remaining > 0 && row.remaining <= 3)).toBe(true);

    const open = listAdminDepartures(db, db.bookings, { capacity: "open" });
    expect(open.rows.every((row) => row.remaining > 3)).toBe(true);
    expect(full.rows.length + few.rows.length + open.rows.length).toBe(db.departures.length);
  });

  it("searches by tour name and departure id", () => {
    const seed = db.departures[0]!;
    const byId = listAdminDepartures(db, db.bookings, { search: seed.id });
    expect(byId.rows.some((row) => row.id === seed.id)).toBe(true);

    const none = listAdminDepartures(db, db.bookings, { search: "no-such-departure-xyz" });
    expect(none.rows).toEqual([]);
    expect(none.revenueCents).toBe(0);
  });

  it("builds the calendar in start-date order", () => {
    const calendar = adminDepartureCalendar(db, db.bookings);
    expect(calendar.departures.length).toBe(db.departures.length);
    const dates = calendar.departures.map((row) => row.startDate);
    expect([...dates].sort()).toEqual(dates);
    expect(calendar.today.length).toBe(10);
  });

  it("offers every tour and guide for the create and edit forms", () => {
    const options = adminDepartureOptions(db);
    expect(options.tours.length).toBe(db.tours.length);
    expect(options.guides.length).toBe(db.guides.length);
    for (const tour of options.tours) {
      expect(tour.durationDays).toBeGreaterThan(0);
      expect(tour.basePriceCents).toBeGreaterThan(0);
    }
  });

  it("builds a detail with one passenger per active pax", () => {
    const departure = db.departures.find((row) =>
      db.bookings.some(
        (booking) => booking.departureId === row.id && booking.status !== "cancelled",
      ),
    )!;
    const detail = adminDepartureDetail(db, db.bookings, departure.id)!;
    const active = db.bookings.filter(
      (booking) => booking.departureId === departure.id && booking.status !== "cancelled",
    );
    const pax = active.reduce(
      (sum, booking) => sum + booking.adults + booking.children + booking.infants,
      0,
    );

    expect(detail.row.id).toBe(departure.id);
    expect(detail.passengers.length).toBe(pax);
    expect(detail.party.adults + detail.party.children + detail.party.infants).toBe(pax);
    expect(detail.passengers.every((passenger) => passenger.name.length > 0)).toBe(true);
    expect(detail.bookings.every((booking) => booking.status !== "cancelled")).toBe(true);
  });

  it("returns null for an unknown departure id", () => {
    expect(adminDepartureDetail(db, db.bookings, "dep-nope")).toBeNull();
  });
});
