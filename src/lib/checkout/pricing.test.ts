import { describe, expect, it } from "vitest";
import {
  CHILD_PRICE_FACTOR,
  DEFAULT_DEPOSIT_PERCENT,
  couponApplies,
  formatCountdown,
  holdSecondsLeft,
  makeBookingRef,
  passportExpiresTooSoon,
  priceBooking,
  splitEvenly,
} from "@/lib/checkout/pricing";

const tour = { basePriceCents: 240_000 }; // $2,400 per adult

describe("priceBooking", () => {
  it("multiplies the base price by the travellers by type", () => {
    const result = priceBooking({ ...tour, adults: 2, children: 1, infants: 1 });
    expect(result.adultsTotal).toBe(480_000);
    expect(result.childrenTotal).toBe(Math.round(240_000 * CHILD_PRICE_FACTOR));
    expect(result.infantsTotal).toBe(0);
    expect(result.travelerCount).toBe(4);
  });

  it("charges extras per traveller and never more than the party size", () => {
    const result = priceBooking({
      ...tour,
      adults: 2,
      extras: [{ id: "ins", priceCents: 12_000, quantity: 9 }],
    });
    expect(result.extrasTotal).toBe(24_000);
    expect(result.subtotal).toBe(480_000 + 24_000);
  });

  it("applies a percent coupon only when the minimum spend is reached", () => {
    const coupon = { code: "SAVE10", kind: "percent" as const, value: 10, minSpendCents: 500_000 };
    const cheap = priceBooking({ ...tour, adults: 1, coupon });
    expect(cheap.couponDiscount).toBe(0);
    expect(couponApplies(coupon, cheap.subtotal)).toBe(false);

    const rich = priceBooking({ ...tour, adults: 3, coupon });
    expect(rich.couponDiscount).toBe(Math.round(rich.subtotal * 0.1));
  });

  it("never lets a fixed coupon push the total below zero", () => {
    const coupon = { code: "BIG", kind: "fixed" as const, value: 999_999_00, minSpendCents: 0 };
    const result = priceBooking({ ...tour, adults: 1, coupon });
    expect(result.couponDiscount).toBe(result.subtotal);
    expect(result.totalCents).toBe(0);
  });

  it("spends the gift card after the coupon and caps it at what is left", () => {
    const coupon = { code: "SAVE10", kind: "percent" as const, value: 10, minSpendCents: 0 };
    const result = priceBooking({ ...tour, adults: 2, coupon, giftCardCents: 10_000_000 });
    expect(result.giftCardApplied).toBe(result.subtotal - result.couponDiscount);
    expect(result.totalCents).toBe(0);
  });

  it("splits the total into a deposit and a balance that add up", () => {
    const result = priceBooking({ ...tour, adults: 2 });
    expect(result.depositDueCents).toBe(
      Math.round((result.totalCents * DEFAULT_DEPOSIT_PERCENT) / 100),
    );
    expect(result.depositDueCents + result.balanceDueCents).toBe(result.totalCents);
  });

  it("gives three instalments that sum exactly to the total", () => {
    for (const total of [0, 1, 2, 99_999, 480_001]) {
      const parts = splitEvenly(total, 3);
      expect(parts).toHaveLength(3);
      expect(parts.reduce((sum, part) => sum + part, 0)).toBe(total);
    }
  });

  it("ignores nonsense traveller counts instead of producing NaN", () => {
    const result = priceBooking({
      basePriceCents: 100_000,
      adults: Number.NaN,
      children: -3,
      infants: Number.POSITIVE_INFINITY,
    });
    expect(Number.isNaN(result.totalCents)).toBe(false);
    expect(result.totalCents).toBe(100_000);
  });
});

describe("hold timer", () => {
  it("counts down and stops at zero", () => {
    expect(holdSecondsLeft(0, 0)).toBe(900);
    expect(holdSecondsLeft(0, 60_000)).toBe(840);
    expect(holdSecondsLeft(0, 900_000)).toBe(0);
    expect(holdSecondsLeft(0, 5_000_000)).toBe(0);
  });

  it("formats MM:SS with a leading zero", () => {
    expect(formatCountdown(900)).toBe("15:00");
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(-4)).toBe("00:00");
  });
});

describe("passport rule", () => {
  it("flags a passport that expires within six months of the return date", () => {
    expect(passportExpiresTooSoon("2027-05-01", "2027-04-01")).toBe(true);
    expect(passportExpiresTooSoon("2029-01-01", "2027-04-01")).toBe(false);
  });
});

describe("makeBookingRef", () => {
  it("matches the seeded reference shape and avoids ambiguous characters", () => {
    const ref = makeBookingRef(() => 0.42);
    expect(ref).toMatch(/^KRN-[2-9A-HJ-NP-Z]{6}$/u);
    expect(ref).not.toMatch(/[01IO]/u);
  });
});
