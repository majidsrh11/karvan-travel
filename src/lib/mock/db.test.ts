import { describe, expect, it } from "vitest";
import { getDatabase } from "./db";
import { tourSchema, destinationSchema, bookingSchema, reviewSchema } from "@/lib/schemas";

const db = getDatabase();

describe("seeded mock database", () => {
  it("has the volumes the brief asks for", () => {
    expect(db.destinations.length).toBeGreaterThanOrEqual(30);
    expect(db.tours.length).toBe(48);
    expect(db.departures.length).toBeGreaterThan(300);
    expect(db.customers.length).toBe(150);
    expect(db.bookings.length).toBeGreaterThanOrEqual(320);
    expect(db.reviews.length).toBe(900);
    expect(db.stays.length).toBe(24);
    expect(db.journal.length).toBe(18);
    expect(db.help.length).toBe(30);
    expect(db.leads.length).toBe(60);
  });

  it("defines exactly twelve hand-written flagship tours", () => {
    const flagships = db.tours.filter(
      (tour) => !tour.id.includes("generated") && tour.id.startsWith("tour-"),
    );
    expect(flagships).toHaveLength(12);
  });

  it("passes the zod schema for every tour, destination and booking", () => {
    for (const tour of db.tours) {
      expect(() => tourSchema.parse(tour)).not.toThrow();
    }
    for (const destination of db.destinations) {
      expect(() => destinationSchema.parse(destination)).not.toThrow();
    }
    for (const booking of db.bookings) {
      expect(() => bookingSchema.parse(booking)).not.toThrow();
    }
    for (const review of db.reviews) {
      expect(() => reviewSchema.parse(review)).not.toThrow();
    }
  });

  it("computes tour ratings from reviews rather than typing them", () => {
    for (const tour of db.tours) {
      const own = db.reviews.filter((review) => review.tourId === tour.id);
      expect(tour.ratingCount).toBe(own.length);
      if (own.length > 0) {
        const average = own.reduce((sum, review) => sum + review.rating, 0) / own.length;
        expect(tour.ratingAvg).toBeCloseTo(Math.round(average * 10) / 10, 5);
      }
    }
  });

  it("never pays more than the booking total", () => {
    for (const booking of db.bookings) {
      expect(booking.paidCents).toBeLessThanOrEqual(booking.totalCents);
    }
  });

  it("gives every flagship tour an itinerary as long as its duration", () => {
    for (const tour of db.tours) {
      expect(tour.itinerary).toHaveLength(tour.durationDays);
    }
  });

  it("keeps departures inside the next 12 months", () => {
    const today = new Date().toISOString().slice(0, 10);
    const horizon = new Date(Date.now() + 366 * 86_400_000).toISOString().slice(0, 10);
    for (const departure of db.departures) {
      expect(departure.startDate >= today).toBe(true);
      expect(departure.startDate <= horizon).toBe(true);
      expect(departure.sold + departure.held).toBeLessThanOrEqual(departure.capacity);
    }
  });

  it("has a bilingual value for every localised field", () => {
    for (const destination of db.destinations) {
      expect(destination.name.en.length).toBeGreaterThan(0);
      expect(destination.name.fa.length).toBeGreaterThan(0);
      expect(destination.summary.fa).not.toBe(destination.summary.en);
    }
  });

  it("keeps the demo traveler from the brief", () => {
    const sara = db.customers.find((customer) => customer.id === "cus-sara-ahmadi");
    expect(sara?.firstName).toBe("Sara");
    expect(sara?.language).toBe("fa");
    const upcoming = db.bookings.find((booking) => booking.ref === "KRN-8H4T2Q");
    expect(upcoming?.status).toBe("deposit-paid");
  });
});
