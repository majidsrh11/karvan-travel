"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";
import { SuccessView } from "./success-view";
import type { Booking, Tour } from "@/lib/schemas";

type Resolved = { booking: Booking; tour: Tour; departureDate: string | null; email: string };

/**
 * Fallback for a booking the server could not see: `/checkout` writes the new
 * booking into the browser's persisted overlay (L-040), so only the client can
 * resolve it. The server already rendered the seeded case; this runs only when
 * the ref was not in the seed.
 *
 * It uses plain state instead of React Query because no `QueryProvider` is
 * mounted in the checkout layout.
 */
export function SuccessClient({ reference }: { reference: string }) {
  const [resolved, setResolved] = React.useState<Resolved | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const booking = await api.bookings.byRef(reference);
      if (!active) return;
      if (!booking) {
        setMissing(true);
        setDone(true);
        return;
      }
      const [tour, departures] = await Promise.all([
        api.tours.byId(booking.tourId),
        api.tours.departures(booking.tourId),
      ]);
      if (!active) return;
      if (!tour) {
        setMissing(true);
        setDone(true);
        return;
      }
      const departure = departures.find((item) => item.id === booking.departureId) ?? null;
      const customer = getDatabase().customers.find((item) => item.id === booking.customerId);
      setResolved({
        booking,
        tour,
        departureDate: departure?.startDate ?? null,
        email: customer?.email ?? "",
      });
      setDone(true);
    })();
    return () => {
      active = false;
    };
  }, [reference]);

  if (!done) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-4 py-10 sm:px-6" aria-busy="true">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-9 w-2/3 animate-pulse rounded bg-muted" />
        <div className="mt-6 h-56 w-full animate-pulse rounded-[var(--radius-media)] bg-muted" />
      </div>
    );
  }

  if (missing || !resolved) notFound();

  return (
    <SuccessView
      booking={resolved.booking}
      tour={resolved.tour}
      departureDate={resolved.departureDate}
      email={resolved.email}
    />
  );
}
