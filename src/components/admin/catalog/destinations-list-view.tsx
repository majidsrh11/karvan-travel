"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Plus, Search, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminDestinationList } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";
import { DestinationDialog } from "./catalog-dialogs";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function DestinationsListView() {
  const t = useTranslations("admin.destinations");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [searchInput, setSearchInput] = React.useState("");
  const [filters, setFilters] = React.useState<{ search?: string }>({});
  const [dialogOpen, setDialogOpen] = React.useState(false);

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
  const query = useAdminQuery<AdminDestinationList | null>(async () => {
    if (!hydrated) return null;
    const data = await api.admin.destinations.list();
    // client-side search filter
    const needle = (filters.search ?? "").trim().toLowerCase();
    if (!needle) return data;
    const rows = data.rows.filter((row) =>
      [row.name.en, row.name.fa, row.country.en, row.country.fa, row.region]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
    return { ...data, rows, filteredTotal: rows.length };
  }, [hydrated, filterKey]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;

  const columns: DataTableColumn<(typeof data.rows)[number]>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortValue: (row) => row.name.en,
      render: (row) => (
        <Link href={`/admin/destinations/${row.id}`} className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.name[locale === "fa" ? "fa" : "en"]}</span>
          <span className="truncate text-[11px] text-muted-foreground">
            {row.country[locale === "fa" ? "fa" : "en"]} · {row.region}
          </span>
        </Link>
      ),
    },
    {
      key: "tours",
      header: t("columns.tours"),
      align: "end",
      sortValue: (row) => row.tourCount,
      render: (row) => <span className="font-sans text-xs tabular">{formatNumber(row.tourCount, locale)}</span>,
    },
    {
      key: "stays",
      header: t("columns.stays"),
      align: "end",
      sortValue: (row) => row.stayCount,
      render: (row) => <span className="font-sans text-xs tabular">{formatNumber(row.stayCount, locale)}</span>,
    },
    {
      key: "bookings",
      header: t("columns.bookings"),
      align: "end",
      sortValue: (row) => row.bookingsCount,
      render: (row) => <span className="font-sans text-xs tabular">{formatNumber(row.bookingsCount, locale)}</span>,
    },
    {
      key: "revenue",
      header: t("columns.revenue"),
      align: "end",
      sortValue: (row) => row.revenueCents,
      render: (row) => (
        <span className="font-sans text-xs tabular">{formatPrice(row.revenueCents, { locale, currency: "USD" })}</span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {t("actions.new")}
            </button>
            <button
              type="button"
              onClick={query.reload}
              aria-label={t("actions.refresh")}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { key: "total", value: data.kpis.total },
          { key: "withTours", value: data.kpis.withTours },
          { key: "withStays", value: data.kpis.withStays },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`kpis.${item.key}`)}
            </p>
            <p className="mt-1 font-display text-2xl tabular">{formatNumber(item.value, locale)}</p>
          </div>
        ))}
      </div>

      <Panel bodyClassName="flex flex-col gap-3">
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">
            {t("filters.search")}
          </span>
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            className="min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>

        {data.rows.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" aria-hidden="true" />}
            title={t("table.emptyTitle")}
            lede={t("table.emptyLede")}
          />
        ) : (
          <DataTable
            label={t("table.title")}
            rows={data.rows}
            columns={columns}
            getRowKey={(row) => row.id}
          />
        )}
        <p className="font-sans text-[11px] text-muted-foreground tabular">
          {t("table.summary", { count: data.filteredTotal })}
        </p>
      </Panel>

      {dialogOpen ? (
        <DestinationDialog
          onClose={() => setDialogOpen(false)}
          onSaved={() => {
            setDialogOpen(false);
            query.reload();
          }}
        />
      ) : null}
    </>
  );
}