/**
 * Relative demo dates. Everything in the mock db is generated from "today"
 * so a buyer never sees a stale demo. Departures are in the next 12 months,
 * bookings over the past 18 months (brief §4 / §11).
 */

const DAY = 86_400_000;

export function today(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

/** Adds whole months, clamping the day to the last valid day of the month. */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getTime());
  const day = target.getUTCDate();
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target;
}

/** YYYY-MM-DD in UTC. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isoDateTime(date: Date): string {
  return date.toISOString();
}

/** A deterministic "days from today" helper for seeds. */
export function inDays(days: number): string {
  return isoDate(addDays(today(), days));
}

export function daysAgoISO(days: number): string {
  return isoDateTime(addDays(today(), -days));
}
