/**
 * Pure account logic — refund calculator, fare difference, rewards tiers,
 * card helpers, passport expiry. No React, no clock unless passed in, so the
 * same functions are safe on the server, in tests and in the browser.
 */

const DAY_MS = 86_400_000;

export interface TierDef {
  id: "explorer" | "voyager" | "nomad-elite";
  minPoints: number;
}

export const TIERS: TierDef[] = [
  { id: "explorer", minPoints: 0 },
  { id: "voyager", minPoints: 1000 },
  { id: "nomad-elite", minPoints: 3000 },
];

export function tierForPoints(points: number): TierDef {
  let current = TIERS[0];
  for (const tier of TIERS) {
    if (points >= tier.minPoints) current = tier;
  }
  return current;
}

export function nextTierInfo(points: number): {
  current: TierDef;
  next: TierDef | null;
  pointsToNext: number;
  progress: number;
} {
  const current = tierForPoints(points);
  const next = TIERS.find((tier) => tier.minPoints > points) ?? null;
  if (!next) return { current, next: null, pointsToNext: 0, progress: 1 };
  const span = next.minPoints - current.minPoints;
  const earned = points - current.minPoints;
  return {
    current,
    next,
    pointsToNext: next.minPoints - points,
    progress: span > 0 ? Math.max(0, Math.min(1, earned / span)) : 1,
  };
}

/** One point per whole US dollar paid. */
export function pointsForCents(cents: number): number {
  return Math.max(0, Math.floor(cents / 100));
}

/* ------------------------------------------------------- refund calculator */

export interface RefundPolicyTier {
  key: "full" | "high" | "half" | "low" | "none";
  minDays: number;
  percent: number;
}

export const REFUND_TIERS: RefundPolicyTier[] = [
  { key: "full", minDays: 60, percent: 100 },
  { key: "high", minDays: 30, percent: 75 },
  { key: "half", minDays: 14, percent: 50 },
  { key: "low", minDays: 7, percent: 25 },
  { key: "none", minDays: 0, percent: 0 },
];

export function daysBetween(fromISO: string, toISO: string): number {
  const from = Date.parse(`${fromISO.slice(0, 10)}T00:00:00Z`);
  const to = Date.parse(`${toISO.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / DAY_MS);
}

export interface RefundResult {
  daysUntilDeparture: number;
  tier: RefundPolicyTier;
  /** Share of the amount paid that comes back, 0–100. */
  percent: number;
  refundCents: number;
  feeCents: number;
}

export function calculateRefund(
  paidCents: number,
  departureISO: string,
  todayISO: string,
): RefundResult {
  const days = daysBetween(todayISO, departureISO);
  const tier =
    REFUND_TIERS.find((item) => days >= item.minDays) ?? REFUND_TIERS[REFUND_TIERS.length - 1];
  const safePaid = Math.max(0, Math.round(paidCents));
  const refundCents = Math.round((safePaid * tier.percent) / 100);
  return {
    daysUntilDeparture: days,
    tier,
    percent: tier.percent,
    refundCents,
    feeCents: safePaid - refundCents,
  };
}

/** Fare difference when moving a booking to a new per-adult unit price. */
export function fareDifference(
  currentUnitCents: number,
  newUnitCents: number,
  travelers: number,
): { currentTotalCents: number; newTotalCents: number; differenceCents: number } {
  const count = Math.max(1, Math.trunc(travelers));
  const currentTotalCents = Math.max(0, Math.round(currentUnitCents)) * count;
  const newTotalCents = Math.max(0, Math.round(newUnitCents)) * count;
  return { currentTotalCents, newTotalCents, differenceCents: newTotalCents - currentTotalCents };
}

/**
 * Fare change applied to an existing booking total: only the unit-price delta
 * is added, so extras and coupons already in `currentTotalCents` stay intact.
 */
export function fareAdjustment(
  currentTotalCents: number,
  currentUnitCents: number,
  newUnitCents: number,
  travelers: number,
): { newTotalCents: number; differenceCents: number } {
  const count = Math.max(1, Math.trunc(travelers));
  const delta =
    (Math.max(0, Math.round(newUnitCents)) - Math.max(0, Math.round(currentUnitCents))) * count;
  const newTotalCents = Math.max(0, Math.round(currentTotalCents) + delta);
  return { newTotalCents, differenceCents: newTotalCents - Math.round(currentTotalCents) };
}

/* ------------------------------------------------------------ card helpers */

export function cardBrandFromNumber(number: string): "visa" | "mastercard" | "amex" {
  const digits = number.replace(/\D/gu, "");
  if (digits.startsWith("4")) return "visa";
  if (/^5[1-5]/u.test(digits) || /^2[2-7]/u.test(digits)) return "mastercard";
  if (/^3[47]/u.test(digits)) return "amex";
  return "visa";
}

/** A card is expired when the end of its expiry month is in the past. */
export function cardIsExpired(
  month: number,
  year: number,
  now: { year: number; month: number } = currentYearMonth(),
): boolean {
  if (year < now.year) return true;
  if (year > now.year) return false;
  return month < now.month;
}

/** Only call in event handlers or client components — `new Date()` is not prerender-safe. */
export function currentYearMonth(date: Date = new Date()): { year: number; month: number } {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function cardExpiringSoon(
  month: number,
  year: number,
  now: { year: number; month: number } = currentYearMonth(),
): boolean {
  const monthsLeft = (year - now.year) * 12 + (month - now.month);
  return monthsLeft <= 2 && monthsLeft >= 0;
}

/* --------------------------------------------------------- passport expiry */

export type PassportStatus = "ok" | "expiring" | "expired";

/**
 * Most destinations want six months of validity after the return date. The
 * status is measured against today, with an optional return date.
 */
export function passportStatus(expiryISO: string, referenceISO: string): PassportStatus {
  const days = daysBetween(referenceISO, expiryISO);
  if (days < 0) return "expired";
  if (days < 182) return "expiring";
  return "ok";
}

/* ------------------------------------------------------------- misc helpers */

export function maskPassport(last4: string): string {
  return `•••• ${last4}`;
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 48);
}

export function totalPartySize(booking: {
  adults: number;
  children: number;
  infants: number;
}): number {
  return booking.adults + booking.children + booking.infants;
}
