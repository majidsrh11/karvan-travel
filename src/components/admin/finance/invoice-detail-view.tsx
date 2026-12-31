"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, CheckCircle2, Download, Send } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import type { AdminInvoiceDetail } from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";
import { InvoiceA4Preview } from "./invoice-a4-preview";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function InvoiceDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.invoices");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [busy, setBusy] = React.useState<string | null>(null);

  const query = useAdminQuery<AdminInvoiceDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.invoices.byId(id);
  }, [hydrated, id]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;

  const data = query.data;
  const inv = data.invoice;

  async function mark(next: "sent" | "paid") {
    setBusy(next);
    try {
      await api.admin.invoices.update(inv.id, { status: next });
      query.reload();
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title={inv.number} lede={inv.status} action={
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/invoice/${inv.id}?locale=${locale}`}
            download
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <Download className="size-3.5" aria-hidden="true" /> {t("actions.download")}
          </a>
          {inv.status !== "sent" && inv.status !== "paid" ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => mark("sent")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted disabled:opacity-45"
            >
              <Send className="size-3.5" aria-hidden="true" /> {t("actions.markSent")}
            </button>
          ) : null}
          {inv.status !== "paid" ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => mark("paid")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" /> {t("actions.markPaid")}
            </button>
          ) : null}
          <Link href="/admin/invoices" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("actions.back")}
          </Link>
        </div>
      } />
      <Panel className="mb-4" title={t("detail.invoice")} bodyClassName="flex flex-col gap-2">
        <p className="font-sans text-xs text-muted-foreground">{t("detail.number")}: {inv.number}</p>
        <p className="font-sans text-xs text-muted-foreground">{t("detail.amount")}: {formatPrice(inv.amountCents, { locale, currency: "USD" })}</p>
        <p className="font-sans text-xs text-muted-foreground">{t("detail.status")}: {inv.status}</p>
        <p className="font-sans text-xs text-muted-foreground">{t("detail.due")}: {inv.dueDate.slice(0, 10)}</p>
        <p className="font-sans text-xs text-muted-foreground">{t("detail.issued")}: {inv.issuedAt.slice(0, 10)}</p>
      </Panel>
      <div className="mb-4">
        <InvoiceA4Preview
          number={inv.number}
          customerName={data.customer ? `${data.customer.firstName} ${data.customer.lastName}` : undefined}
          amountCents={inv.amountCents}
          dueDate={inv.dueDate}
          issuedDate={inv.issuedAt}
          status={inv.status}
        />
      </div>
      <Panel className="mb-4" title={t("detail.customer")} bodyClassName="flex flex-col gap-2">
        {data.customer ? (
          <>
            <p className="font-sans text-xs text-muted-foreground">{data.customer.firstName} {data.customer.lastName}</p>
            <p className="font-sans text-xs text-muted-foreground">{data.customer.email}</p>
          </>
        ) : (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noCustomer")}</p>
        )}
      </Panel>
      <Panel title={t("detail.booking")} bodyClassName="flex flex-col gap-2">
        {data.booking ? (
          <Link href={`/admin/bookings/${data.booking.ref}`} className="font-sans text-sm font-medium hover:text-primary">
            {data.booking.ref}
          </Link>
        ) : (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noBooking")}</p>
        )}
      </Panel>
    </>
  );
}
