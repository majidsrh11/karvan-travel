import { beforeEach, describe, expect, it } from "vitest";
import { mockAdapter } from "@/lib/api/mock-adapter";
import { BOOKINGS_KEY, readBookingsOverlay } from "@/lib/mock/local-overlay";
import { getDatabase } from "@/lib/mock/db";
import { bookingSchema } from "@/lib/schemas";
import { priceBooking } from "@/lib/checkout/pricing";
import { DEMO_ACCOUNTS } from "@/lib/auth/validation";

const SARA = "cus-sara-ahmadi";

describe("checkout → booking", () => {
  beforeEach(async () => {
    await mockAdapter.resetDemoData();
    window.localStorage.clear();
  });

  it("creates a booking the API returns by reference", async () => {
    const tour = getDatabase().tours[0];
    const breakdown = priceBooking({ basePriceCents: tour.basePriceCents, adults: 2 });

    const created = await mockAdapter.bookings.create({
      tourId: tour.id,
      departureId: null,
      customerId: SARA,
      adults: 2,
      children: 0,
      infants: 0,
      totalCents: breakdown.totalCents,
      status: "deposit-paid",
      paidCents: breakdown.depositDueCents,
      paymentMethod: "card",
      extraIds: ["extra-insurance"],
    });

    expect(created.ref).toMatch(/^KRN-[2-9A-HJ-NP-Z]{6}$/u);
    expect(created.status).toBe("deposit-paid");
    expect(created.paidCents).toBe(breakdown.depositDueCents);
    expect(created.paymentMethod).toBe("card");

    const found = await mockAdapter.bookings.byRef(created.ref);
    expect(found?.id).toBe(created.id);
    expect(found?.customerId).toBe(SARA);

    // The row must satisfy the shared schema the account and admin areas read.
    expect(() => bookingSchema.parse(found)).not.toThrow();
  });

  it("makes the booking visible in the customer's trip list", async () => {
    const tour = getDatabase().tours[1];
    const before = await mockAdapter.bookings.list(SARA);

    const created = await mockAdapter.bookings.create({
      tourId: tour.id,
      departureId: null,
      customerId: SARA,
      adults: 1,
      children: 0,
      infants: 0,
      totalCents: 100_000,
      status: "fully-paid",
      paidCents: 100_000,
      paymentMethod: "paypal",
    });

    const after = await mockAdapter.bookings.list(SARA);
    expect(after).toHaveLength(before.length + 1);
    expect(after.some((booking) => booking.ref === created.ref)).toBe(true);
    // And in the administration-wide list (no customer filter).
    const all = await mockAdapter.bookings.list();
    expect(all.some((booking) => booking.ref === created.ref)).toBe(true);
  });

  it("persists the booking to storage so a navigation does not lose it", async () => {
    const tour = getDatabase().tours[2];
    const created = await mockAdapter.bookings.create({
      tourId: tour.id,
      departureId: null,
      customerId: SARA,
      adults: 1,
      children: 0,
      infants: 0,
      totalCents: 50_000,
    });

    const raw = window.localStorage.getItem(BOOKINGS_KEY);
    expect(raw).not.toBeNull();
    const persisted = readBookingsOverlay();
    expect(persisted.some((booking) => booking.ref === created.ref)).toBe(true);
  });

  it("moves a deposit booking to fully-paid when the balance is paid", async () => {
    const tour = getDatabase().tours[3];
    const breakdown = priceBooking({ basePriceCents: tour.basePriceCents, adults: 1 });
    const created = await mockAdapter.bookings.create({
      tourId: tour.id,
      departureId: null,
      customerId: SARA,
      adults: 1,
      children: 0,
      infants: 0,
      totalCents: breakdown.totalCents,
      status: "deposit-paid",
      paidCents: breakdown.depositDueCents,
    });

    const settled = await mockAdapter.bookings.payBalance(created.id, breakdown.balanceDueCents);
    expect(settled.status).toBe("fully-paid");
    expect(settled.paidCents).toBe(breakdown.totalCents);

    const reread = await mockAdapter.bookings.byRef(created.ref);
    expect(reread?.status).toBe("fully-paid");
  });

  it("clears the overlay on resetDemoData", async () => {
    const tour = getDatabase().tours[4];
    const created = await mockAdapter.bookings.create({
      tourId: tour.id,
      departureId: null,
      customerId: SARA,
      adults: 1,
      children: 0,
      infants: 0,
      totalCents: 10_000,
    });
    expect(await mockAdapter.bookings.byRef(created.ref)).not.toBeNull();

    await mockAdapter.resetDemoData();
    expect(await mockAdapter.bookings.byRef(created.ref)).toBeNull();
    expect(readBookingsOverlay()).toHaveLength(0);
  });

  it("rejects a booking for a tour that does not exist", async () => {
    await expect(
      mockAdapter.bookings.create({
        tourId: "tour-does-not-exist",
        departureId: null,
        customerId: SARA,
        adults: 1,
        children: 0,
        infants: 0,
        totalCents: 1,
      }),
    ).rejects.toThrow(/Unknown tour/u);
  });
});

describe("demo accounts", () => {
  it("point at seeded customers so a signed-in checkout can prefill", async () => {
    const traveler = await mockAdapter.customers.byId(SARA);
    expect(traveler?.email).toBe(DEMO_ACCOUNTS.traveler.email);
  });
});
