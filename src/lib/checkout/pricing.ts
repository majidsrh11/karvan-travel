/**
 * Checkout pricing — pure functions, no React, no clock, no randomness.
 *
 * The brief (§8.15) asks for a live breakdown in the order summary: base ×
 * travellers, add-ons, coupon or gift card, deposit vs balance and a
 * pay-in-3 schedule. Keeping that arithmetic here (instead of inside the
 * component) is what makes it testable and keeps the server pre-render
 * deterministic.
 *
 * All money is USD minor units (cents) inside the engine, matching
 * `Booking.totalCents` in `src/lib/schemas`.
 */

/** Children pay this share of the adult price; infants travel free. */
export const CHILD_PRICE_FACTOR = 0.7;
/** Default deposit, as a share of the total. */
export const DEFAULT_DEPOSIT_PERCENT = 20;
/** The seats-hold window the order summary counts down, in seconds. */
export const HOLD_SECONDS = 15 * 60;

export const MAX_TRAVELERS_PER_BOOKING = 9;

export interface ChosenExtra {
  id: string;
  /** USD minor units, per person. */
  priceCents: number;
  quantity: number;
}

export interface CouponLike {
  code: string;
  kind: "percent" | "fixed" | "free-extra";
  value: number;
  minSpendCents: number;
}

export interface PricingInput {
  basePriceCents: number;
  adults: number;
  children?: number;
  infants?: number;
  extras?: ChosenExtra[];
  coupon?: CouponLike | null;
  /** Gift-card balance to spend, USD minor units. */
  giftCardCents?: number;
  /** Deposit share, 0–100; defaults to `DEFAULT_DEPOSIT_PERCENT`. */
  depositPercent?: number;
  /**
   * Per-tour child and infant pricing, as a percentage of the adult price.
   * `Tour.childPercent` / `Tour.infantPercent` carry these, so checkout must use
   * the tour's own numbers rather than the engine's default.
   */
  childPercent?: number;
  infantPercent?: number;
}

export interface PricingBreakdown {
  adultsTotal: number;
  childrenTotal: number;
  infantsTotal: number;
  extrasTotal: number;
  /** travelers + extras, before any discount. */
  subtotal: number;
  couponDiscount: number;
  giftCardApplied: number;
  /** subtotal − couponDiscount − giftCardApplied, never below 0. */
  totalCents: number;
  /** What has to be paid today for a deposit booking. */
  depositDueCents: number;
  balanceDueCents: number;
  /** 3 equal instalments that sum exactly to totalCents. */
  instalments: number[];
  travelerCount: number;
}

function clampCount(value: number | undefined): number {
  if (!Number.isFinite(value ?? Number.NaN)) return 0;
  return Math.max(0, Math.min(MAX_TRAVELERS_PER_BOOKING, Math.trunc(value as number)));
}

function clampPercent(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, value));
}

/**
 * Coupon rules: a percent coupon needs the pre-discount subtotal to reach its
 * minimum spend, a fixed coupon can never push the total below zero. A coupon
 * that does not qualify returns 0 rather than throwing, and `couponApplies`
 * below is what the UI uses to explain why.
 */
export function couponApplies(coupon: CouponLike | null | undefined, subtotal: number): boolean {
  if (!coupon) return false;
  if (coupon.kind === "free-extra") return false;
  return subtotal >= coupon.minSpendCents;
}

function couponDiscountFor(coupon: CouponLike | null | undefined, subtotal: number): number {
  if (!couponApplies(coupon, subtotal)) return 0;
  const raw = coupon!.kind === "percent" ? Math.round((subtotal * coupon!.value) / 100) : coupon!.value;
  return Math.max(0, Math.min(raw, subtotal));
}

/** Splits an amount into `parts` payments that add up to it exactly. */
export function splitEvenly(totalCents: number, parts: number): number[] {
  if (parts <= 0) return [];
  const base = Math.floor(totalCents / parts);
  const remainder = totalCents - base * parts;
  return Array.from({ length: parts }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function priceBooking(input: PricingInput): PricingBreakdown {
  const adults = Math.max(1, clampCount(input.adults) || 1);
  const children = clampCount(input.children);
  const infants = clampCount(input.infants);
  const base = Math.max(0, Math.round(input.basePriceCents));

  // The tour's own percentage wins; the engine constant is only the fallback so
  // a caller that has no tour (a test, a preview) still gets a number.
  const childPercent = clampPercent(input.childPercent, CHILD_PRICE_FACTOR * 100);
  const infantPercent = clampPercent(input.infantPercent, 0);

  const adultsTotal = base * adults;
  const childrenTotal = Math.round((base * childPercent) / 100) * children;
  const infantsTotal = Math.round((base * infantPercent) / 100) * infants;

  const travelerCount = adults + children + infants;
  const extrasTotal = (input.extras ?? []).reduce((sum, extra) => {
    const quantity = Math.max(0, Math.min(travelerCount, Math.trunc(extra.quantity)));
    return sum + Math.max(0, Math.round(extra.priceCents)) * quantity;
  }, 0);

  const subtotal = adultsTotal + childrenTotal + infantsTotal + extrasTotal;
  const couponDiscount = couponDiscountFor(input.coupon, subtotal);
  const afterCoupon = subtotal - couponDiscount;
  const giftCardApplied = Math.max(
    0,
    Math.min(Math.round(input.giftCardCents ?? 0), afterCoupon),
  );
  const totalCents = afterCoupon - giftCardApplied;

  const depositPercent = Math.min(
    100,
    Math.max(0, input.depositPercent ?? DEFAULT_DEPOSIT_PERCENT),
  );
  const depositDueCents = Math.round((totalCents * depositPercent) / 100);

  return {
    adultsTotal,
    childrenTotal,
    infantsTotal,
    extrasTotal,
    subtotal,
    couponDiscount,
    giftCardApplied,
    totalCents,
    depositDueCents,
    balanceDueCents: totalCents - depositDueCents,
    instalments: splitEvenly(totalCents, 3),
    travelerCount,
  };
}

/** True when the passport expires sooner than six months after the return date. */
export function passportExpiresTooSoon(expiryISO: string, returnISO: string): boolean {
  const expiry = Date.parse(`${expiryISO}T00:00:00Z`);
  const ret = Date.parse(`${returnISO}T00:00:00Z`);
  if (Number.isNaN(expiry) || Number.isNaN(ret)) return false;
  const sixMonthsAfterReturn = ret + 182 * 86_400_000;
  return expiry < sixMonthsAfterReturn;
}

/** Seconds left on the seat hold; 0 once it has run out. Pure. */
export function holdSecondsLeft(startedAtMs: number, nowMs: number, windowSeconds = HOLD_SECONDS): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  return Math.max(0, windowSeconds - elapsed);
}

/** Formats a duration in seconds as `MM:SS`. Pure, so it is safe to prerender. */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.trunc(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Booking reference in the shape the seed data uses (`KRN-8H4T2Q`): six
 * characters from an unambiguous alphabet. The caller supplies the randomness so
 * this stays pure and testable.
 */
export function makeBookingRef(random: () => number = Math.random): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let out = "";
  for (let index = 0; index < 6; index += 1) {
    out += alphabet[Math.floor(random() * alphabet.length) % alphabet.length];
  }
  return `KRN-${out}`;
}
