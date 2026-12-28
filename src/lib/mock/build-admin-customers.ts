import type { Booking, Payment, Review } from "@/lib/schemas";
import type { MockDatabase } from "./db";
import type {
  AdminCustomerDetail,
  AdminCustomerList,
  AdminCustomerSegments,
} from "@/lib/schemas/admin";
import { toBookingRow } from "./build-bookings";

export function listAdminCustomers(
  db: MockDatabase,
  bookings: Booking[],
): AdminCustomerList {
  const bookingsByCustomer = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const list = bookingsByCustomer.get(booking.customerId) ?? [];
    list.push(booking);
    bookingsByCustomer.set(booking.customerId, list);
  }

  const rows = db.customers.map((customer) => {
    const cb = bookingsByCustomer.get(customer.id) ?? [];
    const revenueCents = cb
      .filter((b) => b.status !== "cancelled")
      .reduce((sum, b) => sum + b.totalCents, 0);
    const lastBookingAt =
      cb.length === 0
        ? null
        : cb
            .map((b) => b.createdAt)
            .sort()
            .slice(-1)[0];
    return {
      id: customer.id,
      name: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
      country: customer.country,
      tier: customer.tier,
      ltvCents: customer.ltvCents,
      bookingsCount: cb.length,
      revenueCents,
      lastBookingAt,
      tags: customer.tags,
      marketingOptIn: customer.marketingOptIn,
      createdAt: customer.createdAt,
    };
  });

  const voyager = db.customers.filter((c) => c.tier === "voyager").length;
  const elite = db.customers.filter((c) => c.tier === "nomad-elite").length;
  const optedIn = db.customers.filter((c) => c.marketingOptIn).length;

  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: db.customers.length, voyager, elite, optedIn },
  };
}

export function adminCustomerDetail(
  db: MockDatabase,
  bookings: Booking[],
  id: string,
): AdminCustomerDetail | null {
  const customer = db.customers.find((c) => c.id === id);
  if (!customer) return null;

  const customerBookings = bookings.filter((b) => b.customerId === id);
  const bookingRows = customerBookings
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => toBookingRow(db, b));

  const reviews = db.reviews.filter((r: Review) => r.customerId === id);
  const payments: Payment[] = [];
  const dbPayments = (db.payments ?? []) as Payment[];
  for (const p of dbPayments) {
    if (customerBookings.some((b) => b.id === p.bookingId)) payments.push(p);
  }

  const revenueCents = customerBookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + b.totalCents, 0);
  const lastBookingAt =
    customerBookings.length === 0
      ? null
      : customerBookings
          .map((b) => b.createdAt)
          .sort()
          .slice(-1)[0];

  const travelers = db.travelers.filter((t) => t.customerId === id);

  return {
    customer,
    travelers,
    bookings: bookingRows,
    reviews,
    payments,
    totalBookings: customerBookings.length,
    totalRevenueCents: revenueCents,
    lastBookingAt,
  };
}

export function listAdminSegments(
  db: MockDatabase,
  bookings: Booking[],
): AdminCustomerSegments {
  const revenueByCustomer = new Map<string, number>();
  for (const b of bookings) {
    if (b.status === "cancelled") continue;
    revenueByCustomer.set(
      b.customerId,
      (revenueByCustomer.get(b.customerId) ?? 0) + b.totalCents,
    );
  }

  const tiers = ["explorer", "voyager", "nomad-elite"] as const;
  const byTier = tiers.map((tier) => {
    const members = db.customers.filter((c) => c.tier === tier);
    const revenue = members.reduce((s, c) => s + (revenueByCustomer.get(c.id) ?? 0), 0);
    const avgLtv = members.length
      ? Math.round(members.reduce((s, c) => s + c.ltvCents, 0) / members.length)
      : 0;
    return {
      key: tier,
      label: tier,
      count: members.length,
      revenueCents: revenue,
      avgLtvCents: avgLtv,
    };
  });

  const tagSet = new Set<string>();
  for (const c of db.customers) for (const t of c.tags) tagSet.add(t);
  const byTag = Array.from(tagSet)
    .sort()
    .map((tag) => {
      const members = db.customers.filter((c) => c.tags.includes(tag));
      const revenue = members.reduce((s, c) => s + (revenueByCustomer.get(c.id) ?? 0), 0);
      const avgLtv = members.length
        ? Math.round(members.reduce((s, c) => s + c.ltvCents, 0) / members.length)
        : 0;
      return {
        key: tag,
        label: tag,
        count: members.length,
        revenueCents: revenue,
        avgLtvCents: avgLtv,
      };
    });

  const countrySet = new Set(db.customers.map((c) => c.country));
  const byCountry = Array.from(countrySet)
    .sort()
    .map((country) => {
      const members = db.customers.filter((c) => c.country === country);
      const revenue = members.reduce((s, c) => s + (revenueByCustomer.get(c.id) ?? 0), 0);
      const avgLtv = members.length
        ? Math.round(members.reduce((s, c) => s + c.ltvCents, 0) / members.length)
        : 0;
      return {
        key: country,
        label: country,
        count: members.length,
        revenueCents: revenue,
        avgLtvCents: avgLtv,
      };
    });

  return { byTier, byTag, byCountry };
}
