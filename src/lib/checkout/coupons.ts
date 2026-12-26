/**
 * Demo promo codes and the gift-card balance used by checkout. These are the
 * codes the "Try" hint on the payment step quotes; a real deployment would read
 * them from the `coupons` table through the service layer.
 *
 * Kept as data (not inline strings in the component) so the pricing tests and
 * the form agree on the same set.
 */
import type { CouponLike } from "./pricing";

export const DEMO_COUPONS: CouponLike[] = [
  {
    code: "KARVAN10",
    kind: "percent",
    value: 10,
    minSpendCents: 100_000,
  },
  {
    code: "DESERT50",
    kind: "fixed",
    value: 50_000,
    minSpendCents: 200_000,
  },
];

export function findCoupon(code: string): CouponLike | null {
  const normalised = code.trim().toUpperCase();
  return DEMO_COUPONS.find((coupon) => coupon.code === normalised) ?? null;
}

/** Gift-card balance the demo honours; the code is printed on the payment step. */
export const DEMO_GIFT_CARD = { code: "GIFT-2027-CARAVAN", balanceCents: 25_000 } as const;

/** Bank-transfer details shown on the payment step (fictional, obviously). */
export const BANK_DETAILS = {
  beneficiary: "Karvan Journeys Ltd",
  iban: "GB33 BUKB 2020 1545 5500 01",
  swift: "BUKBGB22",
} as const;

/** The USDT deposit address (fictional) and the rate the countdown holds. */
export const USDT_DETAILS = {
  address: "TXk4v9mJ2qQpR7sL8nY6cB3wD1eF5gH2iJ",
  ratePerUsd: 1,
  rateHoldSeconds: 10 * 60,
} as const;
