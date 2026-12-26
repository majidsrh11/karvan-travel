import { beforeEach, describe, expect, it } from "vitest";
import {
  calculateRefund,
  cardBrandFromNumber,
  cardIsExpired,
  fareAdjustment,
  fareDifference,
  nextTierInfo,
  passportStatus,
  pointsForCents,
  slugify,
  tierForPoints,
} from "@/lib/account/logic";
import { mockAdapter } from "@/lib/api/mock-adapter";
import { ACCOUNT_KEYS } from "@/lib/mock/local-overlay";
import { getDatabase } from "@/lib/mock/db";
import { DEMO_TRAVELER_ID } from "@/lib/mock/build-people";

const SARA = DEMO_TRAVELER_ID;

describe("refund calculator", () => {
  it("refunds 100% at 60+ days and steps down by tier", () => {
    const full = calculateRefund(100_000, "2027-06-01", "2027-04-02");
    expect(full.percent).toBe(100);
    expect(full.refundCents).toBe(100_000);
    expect(full.feeCents).toBe(0);

    const high = calculateRefund(100_000, "2027-06-01", "2027-04-20");
    expect(high.daysUntilDeparture).toBe(42);
    expect(high.tier.key).toBe("high");
    expect(high.refundCents).toBe(75_000);

    const half = calculateRefund(100_000, "2027-06-01", "2027-05-10");
    expect(half.tier.key).toBe("half");
    expect(half.refundCents).toBe(50_000);

    const none = calculateRefund(100_000, "2027-06-01", "2027-05-30");
    expect(none.tier.key).toBe("none");
    expect(none.refundCents).toBe(0);
    expect(none.feeCents).toBe(100_000);
  });

  it("computes fare difference for a date change", () => {
    expect(fareDifference(50_000, 56_000, 2)).toEqual({
      currentTotalCents: 100_000,
      newTotalCents: 112_000,
      differenceCents: 12_000,
    });
    expect(fareDifference(50_000, 45_000, 2).differenceCents).toBe(-10_000);
  });

  it("adjusts an existing booking total by the unit-price delta only", () => {
    // 8,560 total includes 200 of extras on top of 4,180 x 2; new unit 4,500.
    expect(fareAdjustment(85_600, 41_800, 45_000, 2)).toEqual({
      newTotalCents: 92_000,
      differenceCents: 6_400,
    });
    expect(fareAdjustment(85_600, 42_800, 40_000, 2)).toEqual({
      newTotalCents: 80_000,
      differenceCents: -5_600,
    });
  });
});

describe("rewards", () => {
  it("maps points to the right tier and progress", () => {
    expect(tierForPoints(200).id).toBe("explorer");
    expect(tierForPoints(2340).id).toBe("voyager");
    const info = nextTierInfo(2340);
    expect(info.next?.id).toBe("nomad-elite");
    expect(info.pointsToNext).toBe(660);
    expect(info.progress).toBeCloseTo(0.67, 2);
    expect(nextTierInfo(3500).next).toBeNull();
  });

  it("awards one point per whole dollar", () => {
    expect(pointsForCents(85_600)).toBe(856);
    expect(pointsForCents(99)).toBe(0);
    expect(pointsForCents(-5)).toBe(0);
  });
});

describe("card and passport helpers", () => {
  it("detects the card brand from the number prefix", () => {
    expect(cardBrandFromNumber("4242424242424242")).toBe("visa");
    expect(cardBrandFromNumber("5105105105105100")).toBe("mastercard");
    expect(cardBrandFromNumber("378282246310005")).toBe("amex");
  });

  it("flags expired cards", () => {
    expect(cardIsExpired(3, 2026, { year: 2026, month: 12 })).toBe(true);
    expect(cardIsExpired(12, 2026, { year: 2026, month: 12 })).toBe(false);
    expect(cardIsExpired(1, 2028, { year: 2026, month: 12 })).toBe(false);
  });

  it("flags passports with less than six months validity", () => {
    expect(passportStatus("2028-01-01", "2026-12-26")).toBe("ok");
    expect(passportStatus("2027-03-01", "2026-12-26")).toBe("expiring");
    expect(passportStatus("2026-01-01", "2026-12-26")).toBe("expired");
  });

  it("builds URL-safe slugs", () => {
    expect(slugify("Japan 2027!")).toBe("japan-2027");
    expect(slugify("  ")).toBe("");
  });
});

describe("account persistence through local-overlay", () => {
  beforeEach(async () => {
    await mockAdapter.resetDemoData();
    window.localStorage.clear();
  });

  it("creates and renames a wishlist collection and keeps it across reads", async () => {
    const before = await mockAdapter.wishlist.collections(SARA);
    const created = await mockAdapter.wishlist.createCollection(SARA, {
      name: "Kyoto spring",
      description: "Cherry blossom week",
    });
    expect(created.slug).toBe("kyoto-spring");
    expect(window.localStorage.getItem(ACCOUNT_KEYS.wishlistCollections)).toContain("Kyoto spring");

    const renamed = await mockAdapter.wishlist.updateCollection(created.id, { name: "Kyoto April" });
    expect(renamed.name).toBe("Kyoto April");

    const after = await mockAdapter.wishlist.collections(SARA);
    expect(after).toHaveLength(before.length + 1);
  });

  it("deletes a wishlist collection and its items", async () => {
    const collections = await mockAdapter.wishlist.collections(SARA);
    const target = collections.find((item) => item.slug === "honeymoon-ideas");
    expect(target).toBeDefined();

    await mockAdapter.wishlist.deleteCollection(target!.id);
    const remaining = await mockAdapter.wishlist.collections(SARA);
    expect(remaining.some((item) => item.id === target!.id)).toBe(false);
    const items = await mockAdapter.wishlist.items(SARA);
    expect(items.some((item) => item.collectionId === target!.id)).toBe(false);
  });

  it("adds a saved card and sets it as default", async () => {
    const card = await mockAdapter.accountPayments.addCard(SARA, {
      holder: "Sara Ahmadi",
      last4: "1881",
      brand: "visa",
      expiryMonth: 8,
      expiryYear: 2029,
    });
    expect(card.holder).toBe("SARA AHMADI");
    const cards = await mockAdapter.accountPayments.setDefaultCard(SARA, card.id);
    expect(cards.find((item) => item.id === card.id)?.isDefault).toBe(true);
    expect(cards.filter((item) => item.isDefault)).toHaveLength(1);
    expect(window.localStorage.getItem(ACCOUNT_KEYS.cards)).toContain(card.id);
  });

  it("marks notifications read and persists preferences", async () => {
    const all = await mockAdapter.notifications.list(SARA);
    expect(all.some((item) => !item.read)).toBe(true);
    await mockAdapter.notifications.markAllRead(SARA);
    const after = await mockAdapter.notifications.list(SARA);
    expect(after.every((item) => item.read)).toBe(true);

    const prefs = await mockAdapter.notifications.prefs(SARA);
    const saved = await mockAdapter.notifications.savePrefs(SARA, {
      ...prefs,
      quietHoursEnabled: false,
      matrix: { ...prefs.matrix, deal: { ...prefs.matrix.deal, email: false } },
    });
    expect(saved.quietHoursEnabled).toBe(false);
    expect((await mockAdapter.notifications.prefs(SARA)).matrix.deal.email).toBe(false);
  });

  it("sends a message reply and marks the thread read", async () => {
    const threads = await mockAdapter.messages.threads(SARA);
    const thread = threads[0]!;
    const updated = await mockAdapter.messages.send(thread.id, "Testing a reply");
    expect(updated.messages).toHaveLength(thread.messages.length + 1);
    expect(updated.messages.at(-1)?.author).toBe("customer");
    expect(updated.messages.at(-1)?.body).toBe("Testing a reply");
    const read = await mockAdapter.messages.markRead(thread.id);
    expect(read.unread).toBe(false);
    expect(window.localStorage.getItem(ACCOUNT_KEYS.threads)).toContain("Testing a reply");
  });

  it("saves a co-traveler profile", async () => {
    const traveller = await mockAdapter.accountTravelers.save(SARA, {
      id: "trav-local-1",
      customerId: SARA,
      firstName: "Mina",
      lastName: "Ahmadi",
      relationship: "friend",
      dateOfBirth: "1992-02-02",
      nationality: "IR",
      passportLast4: "9911",
      passportExpiry: "2030-01-01",
    });
    const list = await mockAdapter.accountTravelers.list(SARA);
    expect(list.some((item) => item.id === traveller.id)).toBe(true);
  });

  it("saves profile and preferences settings", async () => {
    const profile = await mockAdapter.settings.saveProfile(SARA, { airport: "MHD", bio: "Hello" });
    expect(profile.airport).toBe("MHD");
    expect((await mockAdapter.settings.profile(SARA)).bio).toBe("Hello");

    const prefs = await mockAdapter.settings.savePreferences(SARA, { seat: "aisle", room: "twin" });
    expect(prefs.seat).toBe("aisle");
    expect((await mockAdapter.settings.preferences(SARA)).room).toBe("twin");
  });

  it("moves a booking to another departure and updates its total", async () => {
    const booking = (await mockAdapter.bookings.list(SARA)).find(
      (item) => item.id === "bkg-sara-upcoming",
    )!;
    const departures = await mockAdapter.tours.departures(booking.tourId);
    const tour = getDatabase().tours.find((row) => row.id === booking.tourId)!;
    const current = departures.find((item) => item.id === booking.departureId);
    const currentUnit = current?.priceCents ?? tour.basePriceCents;
    // Pick an open departure whose effective price differs from the current one.
    const alt = departures.find(
      (item) =>
        item.id !== booking.departureId &&
        item.status !== "sold-out" &&
        (item.priceCents ?? tour.basePriceCents) !== currentUnit,
    );
    expect(alt).toBeDefined();
    const party = booking.adults + booking.children + booking.infants;
    const expected = fareAdjustment(
      booking.totalCents,
      currentUnit,
      alt!.priceCents ?? tour.basePriceCents,
      party,
    );
    expect(expected.differenceCents).not.toBe(0);
    const updated = await mockAdapter.bookings.changeDeparture(booking.id, alt!.id);
    expect(updated.departureId).toBe(alt!.id);
    expect(updated.totalCents).toBe(expected.newTotalCents);
    expect(updated.status).toBe("deposit-paid");
    expect(window.localStorage.getItem(ACCOUNT_KEYS.refunds) ?? "").not.toContain(booking.id);
    expect(window.localStorage.getItem("karvan:bookings-overlay")).toContain(alt!.id);
    await expect(mockAdapter.bookings.changeDeparture(booking.id, alt!.id)).rejects.toThrow();
  });

  it("records a fare-difference refund when a fully paid booking moves to a cheaper departure", async () => {
    const booking = (await mockAdapter.bookings.list(SARA)).find(
      (item) => item.id === "bkg-sara-upcoming",
    )!;
    const departures = await mockAdapter.tours.departures(booking.tourId);
    const tour = getDatabase().tours.find((row) => row.id === booking.tourId)!;
    const current = departures.find((item) => item.id === booking.departureId);
    const currentUnit = current?.priceCents ?? tour.basePriceCents;
    const cheaper = departures.find(
      (item) =>
        item.id !== booking.departureId &&
        item.status !== "sold-out" &&
        (item.priceCents ?? tour.basePriceCents) < currentUnit,
    );
    expect(cheaper).toBeDefined();
    const paid = await mockAdapter.bookings.payBalance(
      booking.id,
      booking.totalCents - booking.paidCents,
    );
    expect(paid.status).toBe("fully-paid");
    const updated = await mockAdapter.bookings.changeDeparture(booking.id, cheaper!.id);
    expect(updated.totalCents).toBeLessThan(paid.totalCents);
    expect(updated.status).toBe("fully-paid");
    const refunds = await mockAdapter.accountPayments.refunds(SARA);
    const refund = refunds.find((row) => row.bookingId === booking.id && row.reason === "Fare difference");
    expect(refund).toBeDefined();
    expect(refund!.amountCents).toBe(paid.totalCents - updated.totalCents);
    expect(window.localStorage.getItem(ACCOUNT_KEYS.refunds)).toContain(refund!.id);
  });

  it("records the cancellation reason and refund when a booking is cancelled", async () => {
    const bookings = await mockAdapter.bookings.list(SARA);
    const booking = bookings.find((item) => item.status === "deposit-paid" && item.departureId);
    expect(booking).toBeDefined();
    const updated = await mockAdapter.bookings.cancel(booking!.id, { reason: "Change of plans" });
    expect(updated.status).toBe("cancelled");
    expect(updated.cancellationReason).toBe("Change of plans");
    const refunds = await mockAdapter.accountPayments.refunds(SARA);
    const refund = refunds.find((row) => row.bookingId === booking!.id);
    expect(refund).toBeDefined();
    expect(refund!.amountCents).toBeGreaterThan(0);
    expect(refund!.reason).toBe("Change of plans");
    expect(window.localStorage.getItem(ACCOUNT_KEYS.refunds)).toContain(refund!.id);
  });

  it("creates a review and can delete it", async () => {
    const created = await mockAdapter.reviews.create(SARA, {
      bookingId: null,
      tourId: "tour-1",
      rating: 5,
      categories: { guide: 5, accommodation: 5, value: 4, itinerary: 5 },
      title: "Wonderful",
      body: "A trip to remember.",
      photos: [],
      travelerType: "couple",
      anonymous: false,
    });
    expect((await mockAdapter.reviews.mine(SARA)).some((item) => item.id === created.id)).toBe(true);
    await mockAdapter.reviews.remove(created.id);
    expect((await mockAdapter.reviews.mine(SARA)).some((item) => item.id === created.id)).toBe(false);
  });
});
