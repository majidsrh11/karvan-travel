/**
 * Persisted demo overlay.
 *
 * The mock adapter keeps its mutations in memory, which is enough for one tab
 * but not for the brief's requirement that a booking made in `/checkout` shows
 * up in `/account/trips` *and* `/admin/bookings` after a navigation — Next
 * remounts the tree and a full reload drops a module-local Map.
 *
 * So the overlay is mirrored into `localStorage` in the browser and left
 * untouched on the server (where it must stay deterministic for prerender,
 * L-021/L-022). Reads always merge seed + overlay, so the demo still starts
 * from the same 321 bookings every time.
 */
import type { Booking, Lead } from "@/lib/schemas";

export const BOOKINGS_KEY = "karvan:bookings-overlay";
export const LEADS_KEY = "karvan:leads-overlay";

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    // Private mode / blocked storage: the demo still works, just not persisted.
    return null;
  }
}

function readArray<T>(key: string): T[] {
  const store = storage();
  if (!store) return [];
  const raw = store.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    // A corrupt entry must not take the demo down.
    store.removeItem(key);
    return [];
  }
}

function writeArray<T>(key: string, value: T[]): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Quota errors are not worth breaking a checkout for.
  }
}

export function readBookingsOverlay(): Booking[] {
  return readArray<Booking>(BOOKINGS_KEY);
}

export function upsertBookingOverlay(booking: Booking): void {
  const current = readBookingsOverlay();
  const index = current.findIndex((item) => item.id === booking.id);
  if (index >= 0) current[index] = booking;
  else current.push(booking);
  writeArray(BOOKINGS_KEY, current);
}

export function readLeadsOverlay(): Lead[] {
  return readArray<Lead>(LEADS_KEY);
}

export function addLeadOverlay(lead: Lead): void {
  writeArray(LEADS_KEY, [lead, ...readLeadsOverlay()]);
}

export function clearOverlays(): void {
  const store = storage();
  if (!store) return;
  store.removeItem(BOOKINGS_KEY);
  store.removeItem(LEADS_KEY);
}
