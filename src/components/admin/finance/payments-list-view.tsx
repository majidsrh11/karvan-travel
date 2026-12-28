"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Search, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminPaymentList } from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function PaymentsListView() {
  const t = useTranslations("admin.payments");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [searchInput, setSearchInput] = React.useState("");
  const [filters, setFilters] = React.useState<{ search?: string }>({});

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => {
        const next = searchInput.trim();
        if ((current.search ?? "") === next) return current;
        return { ...current, search: next || undefined };
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filterKey = JSON.stringify(filters);
  const query = useAdminQuery<AdminPaymentList | null>(async () => {
    if (!hydrated) return null;
    const data = await api.admin.payments.list();
    const needle = (filters.search ?? "").trim().toLowerCase();
    if (!needle) return data;
    const rows = data.rows.filter((row) =>
      [row.bookingRef, row.customerName, row.method, row.status].join(" ").toLowerCase().includes(needle),
    );
    return { ...data, rows, filteredTotal: rows.length };
  }, [hydrated, filterKey]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;
  const columns: DataTableColumn<(typeof data.rows)[number]>[] = [
    { key: "ref", header: t("columns.booking"), sortValue: (r) => r.bookingRef, render: (r) => (
      <Link href={`/admin/bookings/${r.bookingRef}`} className="font-medium hover:text-primary">{r.bookingRef}</Link>
    )},
    { key: "customer", header: t("columns.customer"), sortValue: (r) => r.customerName, render: (r) => <span className="truncate">{r.customerName}</span> },
    { key: "amount", header: t("columns.amount"), align: "end", sortValue: (r) => r.amountCents, render: (r) => formatPrice(r.amountCents, { locale, currency: "USD" }) },
    { key: "method", header: t("columns.method"), sortValue: (r) => r.method, render: (r) => <span className="text-xs capitalize">{r.method}</span> },
    { key: "status", header: t("columns.status"), sortValue: (r) => r.status, render: (r) => <span className="text-xs capitalize">{r.status}</span> },
    { key: "date", header: t("columns.date"), sortValue: (r) => r.createdAt, render: (r) => <span className="text-xs">{r.createdAt.slice(0, 10)}</span> },
  ];

  return (
    <>
      <PageHeader title={t("title")} lede={t("lede")} action={
        <button type="button" onClick={query.reload} aria-label={t("actions.refresh")} className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground">
          <RefreshCw className="size-4" aria-hidden="true" />
        </button>
      } />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { key: "total", value: data.kpis.total },
          { key: "succeeded", value: data.kpis.succeeded },
          { key: "failed", value: data.kpis.failed },
          { key: "refunded", value: data.kpis.refunded },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(`kpis.${item.key}`)}</p>
            <p className="mt-1 font-display text-2xl tabular">{formatNumber(item.value, locale)}</p>
          </div>
        ))}
      </div>
      <Panel bodyClassName="flex flex-col gap-3">
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("filters.search")}</span>
          <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("filters.searchPlaceholder")} className="min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]" />
        </label>
        {data.rows.length === 0 ? (
          <EmptyState icon={<Search className="size-5" aria-hidden="true" />} title={t("table.emptyTitle")} lede={t("table.emptyLede")} />
        ) : (
          <DataTable label={t("table.title")} rows={data.rows} columns={columns} getRowKey={(r) => r.id} />
        )}
        <p className="font-sans text-[11px] text-muted-foreground tabular">{t("table.summary", { count: data.filteredTotal })}</p>
      </Panel>
    </>
  );
}
