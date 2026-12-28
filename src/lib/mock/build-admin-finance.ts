import type { Booking, Invoice, Payment, Refund } from "@/lib/schemas";
import type { MockDatabase } from "./db";
import type {
  AdminInvoiceDetail,
  AdminInvoiceList,
  AdminPaymentList,
  AdminRefundList,
} from "@/lib/schemas/admin";
import type { AdminPaymentRow, AdminRefundRow, AdminInvoiceRow } from "@/lib/schemas/admin";

function bookingRef(db: MockDatabase, bookingId: string | null): string {
  if (!bookingId) return "";
  return db.bookings.find((b) => b.id === bookingId)?.ref ?? bookingId;
}

function customerName(db: MockDatabase, customerId: string): string {
  const c = db.customers.find((x) => x.id === customerId);
  return c ? `${c.firstName} ${c.lastName}` : customerId;
}

export function listAdminPayments(db: MockDatabase, bookings: Booking[]): AdminPaymentList {
  const rows: AdminPaymentRow[] = db.payments.map((p: Payment) => {
    const booking = bookings.find((b) => b.id === p.bookingId);
    return {
      id: p.id,
      bookingId: p.bookingId,
      bookingRef: booking?.ref ?? bookingRef(db, p.bookingId),
      customerName: booking ? customerName(db, booking.customerId) : "",
      amountCents: p.amountCents,
      currency: p.currency,
      method: p.method,
      status: p.status,
      createdAt: p.createdAt,
    };
  });
  const succeeded = rows.filter((r) => r.status === "succeeded").length;
  const failed = rows.filter((r) => r.status === "failed").length;
  const refunded = rows.filter((r) => r.status === "refunded").length;
  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: rows.length, succeeded, failed, refunded },
  };
}

export function listAdminRefunds(
  db: MockDatabase,
  bookings: Booking[],
  refunds: Refund[],
): AdminRefundList {
  const rows: AdminRefundRow[] = refunds.map((r: Refund) => {
    const booking = bookings.find((b) => b.id === r.bookingId);
    return {
      id: r.id,
      bookingId: r.bookingId,
      bookingRef: booking?.ref ?? bookingRef(db, r.bookingId),
      customerName: booking ? customerName(db, booking.customerId) : "",
      amountCents: r.amountCents,
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt,
    };
  });
  const requested = rows.filter((r) => r.status === "requested").length;
  const approved = rows.filter((r) => r.status === "approved").length;
  const paid = rows.filter((r) => r.status === "paid").length;
  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: rows.length, requested, approved, paid },
  };
}

export function listAdminInvoices(db: MockDatabase): AdminInvoiceList {
  const rows: AdminInvoiceRow[] = db.invoices.map((inv: Invoice) => ({
    id: inv.id,
    number: inv.number,
    customerId: inv.customerId,
    customerName: customerName(db, inv.customerId),
    bookingId: inv.bookingId,
    amountCents: inv.amountCents,
    status: inv.status,
    dueDate: inv.dueDate,
    issuedAt: inv.issuedAt,
  }));
  const paid = rows.filter((r) => r.status === "paid").length;
  const overdue = rows.filter((r) => r.status === "overdue").length;
  const draft = rows.filter((r) => r.status === "draft").length;
  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: rows.length, paid, overdue, draft },
  };
}

export function adminInvoiceDetail(
  db: MockDatabase,
  id: string,
): AdminInvoiceDetail | null {
  const invoice = db.invoices.find((i) => i.id === id);
  if (!invoice) return null;
  const customer = db.customers.find((c) => c.id === invoice.customerId) ?? null;
  const booking = invoice.bookingId
    ? (db.bookings.find((b) => b.id === invoice.bookingId) ?? null)
    : null;
  return { invoice, customer, booking };
}
