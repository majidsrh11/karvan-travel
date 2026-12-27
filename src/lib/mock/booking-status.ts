import type { BookingStatus } from "@/lib/schemas";

/**
 * Column and tab order for the bookings list, board and status filters. Lives
 * outside the mock builder so a client component can import it without pulling
 * the seeded database into the browser bundle.
 */
export const BOOKING_STATUS_ORDER: BookingStatus[] = [
  "pending",
  "confirmed",
  "deposit-paid",
  "fully-paid",
  "completed",
  "cancelled",
];
