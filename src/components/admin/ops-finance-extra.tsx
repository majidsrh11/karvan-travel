"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/api/client";
import { Download } from "lucide-react";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminFinanceReport, AdminPayoutList, AdminPayoutRow } from "@/lib/schemas/admin";
import { ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, KpiStrip, useDebounced, useHydrated } from "./opsutil";
import { DataTable, type DataTableColumn } from "./data-table";

export function PayoutsListView() {
  const t = useTranslations("admin.ops.payouts");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminPayoutList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.payouts.list();
  }, [hydrated]);
  const data = query.data;

  async function advance(row: AdminPayoutRow) {
    const next = row.status === "scheduled" ? "sent" : row.status === "sent" ? "paid" : null;
    if (!next || busyId) return;
    setBusyId(row.id);
    setFailed(false);
    try {
      await api.admin.payouts.update(row.id, { status: next });
      query.reload();
    } catch {
      setFailed(true);
    } finally {
      setBusyId(null);
    }
  }
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.supplierName, r.period, r.status].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminPayoutRow>[] = [
    { key: "supplier", header: t("columns.supplier"), sortValue: (r) => r.supplierName, render: (r) => <span className="font-medium">{r.supplierName}</span> },
    { key: "period", header: t("columns.period"), sortValue: (r) => r.period, render: (r) => <span className="text-xs">{r.period}</span> },
    { key: "amount", header: t("columns.amount"), align: "end", sortValue: (r) => r.amountCents, render: (r) => formatPrice(r.amountCents, { locale, currency: "USD" }) },
    { key: "status", header: t("columns.status"), sortValue: (r) => r.status, render: (r) => <span className="text-xs">{t(`statuses.${r.status}`)}</span> },
    { key: "due", header: t("columns.due"), sortValue: (r) => r.dueDate, render: (r) => <span className="text-xs">{r.dueDate}</span> },
    {
      key: "actions",
      header: t("columns.actions"),
      render: (r) =>
        r.status === "paid" ? (
          <span className="text-xs text-muted-foreground">—</span>
        ) : (
          <button
            type="button"
            onClick={() => void advance(r)}
            disabled={busyId === r.id}
            className="min-h-8 whitespace-nowrap rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-45"
          >
            {r.status === "scheduled" ? t("actions.markSent") : t("actions.markPaid")}
          </button>
        ),
    },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={failed ? t("actions.failed") : t("lede")}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      kpis={
        data
          ? [
              { label: t("kpis.total"), value: formatNumber(data.kpis.total, locale) },
              { label: t("kpis.scheduled"), value: formatNumber(data.kpis.scheduled, locale) },
              { label: t("kpis.paid"), value: formatPrice(data.kpis.paidCents, { locale, currency: "USD" }) },
            ]
          : undefined
      }
      searchLabel={t("filters.search")}
      searchPlaceholder={t("filters.searchPlaceholder")}
      searchValue={search}
      onSearchChange={setSearch}
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableLabel={t("table.title")}
      summary={t("table.summary", { count: rows.length })}
      emptyTitle={t("table.emptyTitle")}
      emptyLede={t("table.emptyLede")}
    />
  );
}

export function FinanceReportView() {
  const t = useTranslations("admin.ops.financeReport");
  const locale = useLocale();
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminFinanceReport | null>(async () => {
    if (!hydrated) return null;
    return api.admin.financeReports.report();
  }, [hydrated]);

  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading || !query.data) return <LoadingPanel />;
  const report = query.data;
  const marginPercent =
    report.totals.revenueCents > 0
      ? Math.round((report.totals.marginCents / report.totals.revenueCents) * 100)
      : 0;

  const tourColumns: DataTableColumn<AdminFinanceReport["byTour"][number]>[] = [
    { key: "title", header: t("columns.tour"), sortValue: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
    { key: "revenue", header: t("columns.revenue"), align: "end", sortValue: (r) => r.revenueCents, render: (r) => formatPrice(r.revenueCents, { locale, currency: "USD" }) },
    { key: "cost", header: t("columns.cost"), align: "end", sortValue: (r) => r.costCents, render: (r) => formatPrice(r.costCents, { locale, currency: "USD" }) },
    { key: "margin", header: t("columns.margin"), align: "end", sortValue: (r) => r.marginCents, render: (r) => formatPrice(r.marginCents, { locale, currency: "USD" }) },
  ];

  function exportCsv() {
    const lines: string[] = ["section,tour,period,revenueCents,costCents,marginCents"];
    for (const row of report.byTour) {
      lines.push(`tour,${row.title.replace(/,/g, " ")},,${row.revenueCents},${row.costCents},${row.marginCents}`);
    }
    for (const row of report.byMonth) {
      lines.push(`month,,${row.month},${row.revenueCents},${row.costCents},${row.revenueCents - row.costCents}`);
    }
    lines.push(`total,,,${report.totals.revenueCents},${report.totals.costCents},${report.totals.marginCents}`);
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "karvan-finance-report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            {t("export")}
          </button>
        }
      />
      <KpiStrip
        items={[
          { label: t("kpis.revenue"), value: formatPrice(report.totals.revenueCents, { locale, currency: "USD" }) },
          { label: t("kpis.cost"), value: formatPrice(report.totals.costCents, { locale, currency: "USD" }) },
          { label: t("kpis.margin"), value: formatPrice(report.totals.marginCents, { locale, currency: "USD" }) },
          { label: t("kpis.marginPercent"), value: `${marginPercent}%` },
        ]}
      />
      <Panel className="mb-4" title={t("byTour")} bodyClassName="min-w-0">
        <DataTable label={t("byTour")} rows={report.byTour} columns={tourColumns} getRowKey={(r) => r.tourId} />
      </Panel>
      <Panel title={t("byMonth")} bodyClassName="flex flex-col gap-2">
        {report.byMonth.map((month) => (
          <div key={month.month} className="flex items-center justify-between rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm">
            <span className="tabular font-medium">{month.month}</span>
            <span className="flex gap-4 tabular">
              <span>{formatPrice(month.revenueCents, { locale, currency: "USD" })}</span>
              <span className="text-muted-foreground">−{formatPrice(month.costCents, { locale, currency: "USD" })}</span>
            </span>
          </div>
        ))}
      </Panel>
    </>
  );
}
