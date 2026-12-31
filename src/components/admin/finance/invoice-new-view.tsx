"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api/client";
import type { AdminCustomerList } from "@/lib/schemas/admin";
import { ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";
import { InvoiceA4Preview } from "./invoice-a4-preview";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function InvoiceNewView() {
  const t = useTranslations("admin.invoices");
  const router = useRouter();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const customersQuery = useAdminQuery<AdminCustomerList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.customers.list();
  }, [hydrated]);

  const [customerId, setCustomerId] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [status, setStatus] = React.useState("draft");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!hydrated) return <LoadingPanel />;
  if (customersQuery.error) return <ErrorPanel onRetry={customersQuery.reload} />;
  if (customersQuery.loading || !customersQuery.data) return <LoadingPanel />;

  const customers = customersQuery.data?.rows ?? [];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const cents = Math.round(Number(amount) * 100);
      const inv = await api.admin.invoices.create({
        customerId,
        bookingId: null,
        amountCents: cents,
        dueDate: dueDate ? new Date(dueDate).toISOString() : new Date().toISOString(),
        status: status as "draft" | "sent",
      });
      router.push(`/admin/invoices/${inv.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={t("new.title")} lede={t("new.lede")} action={
        <button type="button" onClick={() => router.push("/admin/invoices")} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("actions.back")}
        </button>
      } />
      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel bodyClassName="flex flex-col gap-3">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.customer")}</span>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm" required>
              <option value="">{t("new.selectCustomer")}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.amount")}</span>
            <input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.dueDate")}</span>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.status")}</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm">
              <option value="draft">draft</option>
              <option value="sent">sent</option>
            </select>
          </label>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <button type="submit" disabled={busy} className="inline-flex min-h-9 items-center justify-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45">
            {busy ? t("new.creating") : t("new.create")}
          </button>
        </form>
      </Panel>
      <InvoiceA4Preview
        customerName={customers.find((customer) => customer.id === customerId)?.name}
        amountCents={Number.isFinite(Number(amount)) && Number(amount) > 0 ? Math.round(Number(amount) * 100) : undefined}
        dueDate={dueDate || undefined}
        issuedDate={new Date().toISOString().slice(0, 10)}
        status={status}
      />
      </div>
    </>
  );
}
