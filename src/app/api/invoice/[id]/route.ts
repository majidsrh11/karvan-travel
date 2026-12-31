import { getTranslations } from "next-intl/server";
import { getDatabase } from "@/lib/mock/db";
import { INVOICES_KEY, readOverlay } from "@/lib/mock/local-overlay";
import { renderInvoicePdf } from "@/lib/pdf/invoice";
import type { Invoice } from "@/lib/schemas";

/**
 * Branded invoice PDF (row 59): `GET /api/invoice/[id]?locale=en|fa`.
 * Reads the seed plus the console overlay so console-created and updated
 * invoices (sent/paid) download with the current status.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const locale = new URL(request.url).searchParams.get("locale") === "fa" ? "fa" : "en";
  const db = getDatabase();
  const overrides = readOverlay<Invoice>(INVOICES_KEY);
  const invoice = overrides.find((item) => item.id === id) ?? db.invoices.find((item) => item.id === id);
  if (!invoice) {
    return new Response("Not found", { status: 404 });
  }

  const t = await getTranslations({ locale, namespace: "admin.invoices" });
  const customer = db.customers.find((item) => item.id === invoice.customerId);
  const customerName = customer
    ? `${customer.firstName} ${customer.lastName}`
    : t("preview.noCustomer");

  const pdf = await renderInvoicePdf(invoice, customerName, locale, {
    title: t("preview.invoice"),
    number: t("preview.number"),
    issued: t("preview.issued"),
    due: t("preview.due"),
    status: t("preview.status"),
    billTo: t("preview.billTo"),
    description: t("preview.description"),
    service: t("preview.service"),
    total: t("preview.total"),
    footer: t("preview.footer"),
  });

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="karvan-invoice-${invoice.number.toLowerCase()}-${locale}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
