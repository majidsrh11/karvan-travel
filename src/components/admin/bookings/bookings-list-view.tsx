"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Check,
  Columns3,
  Download,
  Eye,
  FilterX,
  Mail,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api/client";
import { useAdminBookingsUi } from "@/stores/admin-bookings-store";
import { formatDate, formatRelative } from "@/lib/format";
import type {
  AdminBookingDetail,
  AdminBookingFilters,
  AdminBookingList,
  AdminBookingOptions,
  AdminBookingRow,
  AdminBookingChannel,
  AdminBookingPaymentState,
} from "@/lib/schemas/admin";
import type { BookingStatus as Status } from "@/lib/schemas";
import { cn } from "@/lib/cn";
import { BOOKING_STATUS_ORDER } from "@/lib/mock/booking-status";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  StatusPill,
  useAdminQuery,
} from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";
import { BookingsNav, money } from "./shared";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const CHANNELS: AdminBookingChannel[] = ["direct", "organic", "paid", "agent", "referral"];
const PAYMENT_STATES: AdminBookingPaymentState[] = ["paid", "partial", "unpaid"];
/** 321 seeded bookings would make a 20,000px page; 25 per page keeps it usable. */
const PAGE_SIZE = 25;

interface BuiltInView {
  id: string;
  labelKey: string;
  filters: AdminBookingFilters;
}

const BUILT_IN_VIEWS: BuiltInView[] = [
  { id: "all", labelKey: "savedViews.builtin.all", filters: {} },
  { id: "unpaid", labelKey: "savedViews.builtin.unpaid", filters: { payment: "unpaid" } },
  { id: "deposit", labelKey: "savedViews.builtin.deposit", filters: { status: ["deposit-paid"] } },
  { id: "cancelled", labelKey: "savedViews.builtin.cancelled", filters: { status: ["cancelled"] } },
];

function hasFilters(filters: AdminBookingFilters): boolean {
  return Object.values(filters).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined && value !== "",
  );
}

export function BookingsListView() {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const savedViews = useAdminBookingsUi((state) => state.savedViews);
  const addSavedView = useAdminBookingsUi((state) => state.addSavedView);
  const removeSavedView = useAdminBookingsUi((state) => state.removeSavedView);
  const togglePinnedView = useAdminBookingsUi((state) => state.togglePinnedView);
  const hiddenColumns = useAdminBookingsUi((state) => state.hiddenColumns);
  const toggleColumn = useAdminBookingsUi((state) => state.toggleColumn);
  const resetColumns = useAdminBookingsUi((state) => state.resetColumns);

  const [filters, setFilters] = React.useState<AdminBookingFilters>({});
  const [activeView, setActiveView] = React.useState("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [viewName, setViewName] = React.useState("");
  const [peekRef, setPeekRef] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = React.useState<Status>("confirmed");
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const filterKey = JSON.stringify(filters);
  const query = useAdminQuery<{ list: AdminBookingList; options: AdminBookingOptions } | null>(
    async () => {
      if (!hydrated) return null;
      const [list, options] = await Promise.all([
        api.admin.bookings.list(filters),
        api.admin.bookings.options(),
      ]);
      return { list, options };
    },
    [hydrated, filterKey],
  );

  /* Debounced search so typing does not fire one request per key. */
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => {
        const next = searchInput.trim();
        if ((current.search ?? "") === next) return current;
        setPage(1);
        return { ...current, search: next || undefined };
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { list, options } = query.data;

  function applyView(view: BuiltInView) {
    setFilters(view.filters);
    setActiveView(view.id);
    setSearchInput(view.filters.search ?? "");
    setPage(1);
    setSelected([]);
    setNotice(null);
  }

  function applySavedView(id: string) {
    const view = savedViews.find((item) => item.id === id);
    if (!view) return;
    setFilters(view.filters);
    setActiveView(view.id);
    setSearchInput(view.filters.search ?? "");
    setPage(1);
    setSelected([]);
    setNotice(null);
  }

  function patchFilters(patch: Partial<AdminBookingFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setActiveView("custom");
    setPage(1);
    setSelected([]);
    setNotice(null);
  }

  function toggleStatus(status: Status) {
    const current = filters.status ?? [];
    const next = current.includes(status)
      ? current.filter((value) => value !== status)
      : [...current, status];
    patchFilters({ status: next.length > 0 ? next : undefined });
  }

  function clearFilters() {
    setFilters({});
    setSearchInput("");
    setActiveView("all");
    setPage(1);
    setSelected([]);
    setNotice(null);
  }

  function downloadCsv(rows: AdminBookingRow[], filename: string) {
    const lines = [
      "ref,customer,email,tour,departure,pax,total,paid,balance,status,channel,created",
      ...rows.map((row) =>
        [
          row.ref,
          row.customerName,
          row.customerEmail,
          row.tourTitle.en.replace(/,/g, " "),
          row.departureStart ?? "",
          row.pax,
          row.totalCents,
          row.paidCents,
          row.balanceCents,
          row.status,
          row.channel,
          row.createdAt,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function saveView(event: React.FormEvent) {
    event.preventDefault();
    if (!viewName.trim()) return;
    const view = addSavedView(viewName, filters);
    setActiveView(view.id);
    setViewName("");
  }

  function exportCsv() {
    downloadCsv(list.rows, "karvan-bookings.csv");
  }

  const selectedRows = list.rows.filter((row) => selected.includes(row.id));
  // Only ids on the current page count, so a stale selection cannot act on hidden rows.
  const pageSelectedIds = selected.filter((id) => pageRows.some((row) => row.id === id));

  async function applyBulkStatus() {
    if (selectedRows.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selectedRows.map((row) => api.admin.bookings.update(row.ref, { status: bulkStatus })),
      );
      setNotice(t("bulk.updated", { count: selectedRows.length }));
      setSelected([]);
      query.reload();
    } catch {
      setNotice(t("bulk.failed"));
    } finally {
      setBulkBusy(false);
    }
  }

  function sendReminder() {
    if (selectedRows.length === 0) return;
    setNotice(t("bulk.reminded", { count: selectedRows.length }));
  }

  function toggleRow(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setNotice(null);
  }

  function togglePage() {
    const pageKeys = pageRows.map((row) => row.id);
    const allSelected = pageKeys.every((key) => selected.includes(key));
    setSelected((current) =>
      allSelected
        ? current.filter((key) => !pageKeys.includes(key))
        : Array.from(new Set([...current, ...pageKeys])),
    );
    setNotice(null);
  }

  const pageCount = Math.max(1, Math.ceil(list.rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = list.rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const rangeFrom = list.rows.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeTo = Math.min(list.rows.length, currentPage * PAGE_SIZE);

  const columns: DataTableColumn<AdminBookingRow>[] = [
    {
      key: "ref",
      header: t("columns.ref"),
      className: "whitespace-nowrap",
      sortValue: (row) => row.ref,
      render: (row) => (
        <Link
          href={`/admin/bookings/${row.ref}`}
          onClick={(event) => event.stopPropagation()}
          className="font-mono text-xs font-semibold text-primary underline-offset-2 hover:underline"
        >
          {row.ref}
        </Link>
      ),
    },
    {
      key: "customer",
      header: t("columns.customer"),
      sortValue: (row) => row.customerName,
      render: (row) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.customerName}</span>
          <span className="truncate text-[11px] text-muted-foreground">{row.customerEmail}</span>
        </span>
      ),
    },
    {
      key: "tour",
      header: t("columns.tour"),
      sortValue: (row) => row.tourTitle.en,
      render: (row) => <span className="block max-w-44 truncate">{row.tourTitle[locale === "fa" ? "fa" : "en"]}</span>,
    },
    {
      key: "departure",
      header: t("columns.departure"),
      sortValue: (row) => row.departureStart ?? "",
      render: (row) =>
        row.departureStart ? (
          <span className="whitespace-nowrap text-xs">{formatDate(row.departureStart, locale, { style: "short" })}</span>
        ) : (
          <span className="text-xs text-muted-foreground">{t("columns.noDeparture")}</span>
        ),
    },
    {
      key: "pax",
      header: t("columns.pax"),
      align: "end",
      sortValue: (row) => row.pax,
      render: (row) => <span className="tabular">{row.pax}</span>,
    },
    {
      key: "total",
      header: t("columns.total"),
      align: "end",
      sortValue: (row) => row.totalCents,
      render: (row) => <span className="whitespace-nowrap tabular">{money(row.totalCents, locale)}</span>,
    },
    {
      key: "balance",
      header: t("columns.balance"),
      align: "end",
      sortValue: (row) => row.balanceCents,
      render: (row) => (
        <span
          className={cn(
            "whitespace-nowrap tabular",
            row.balanceCents > 0 ? "font-semibold text-warning" : "text-muted-foreground",
          )}
        >
          {row.balanceCents > 0 ? money(row.balanceCents, locale) : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: t("columns.status"),
      sortValue: (row) => row.status,
      render: (row) => <StatusPill kind="booking" status={row.status} />,
    },
    {
      key: "channel",
      header: t("columns.channel"),
      sortValue: (row) => row.channel,
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {t(`channel.${row.channel}`)}
        </span>
      ),
    },
    {
      key: "created",
      header: t("columns.created"),
      sortValue: (row) => row.createdAt,
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatRelative(row.createdAt, locale)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "end",
      render: (row) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setPeekRef(row.ref);
          }}
          aria-label={`${t("columns.open")} ${row.ref}`}
          className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          <Eye className="size-4" aria-hidden="true" />
        </button>
      ),
    },
  ];

  const card = (row: AdminBookingRow) => (
    <div className="flex items-start gap-2 rounded-[var(--radius-card)] border border-border bg-card p-3.5 shadow-sm">
      <input
        type="checkbox"
        checked={selected.includes(row.id)}
        onChange={() => toggleRow(row.id)}
        aria-label={`${t("columns.selectRow")} ${row.ref}`}
        className="mt-1 size-3.5 shrink-0 accent-[var(--primary)]"
      />
      <button
        type="button"
        onClick={() => setPeekRef(row.ref)}
        className="flex min-w-0 flex-1 flex-col gap-2 text-start"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold">{row.ref}</span>
          <StatusPill kind="booking" status={row.status} />
        </span>
        <span className="block truncate font-sans text-sm font-medium">
          {row.customerName} · {row.tourTitle[locale === "fa" ? "fa" : "en"]}
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 font-sans text-xs text-muted-foreground">
          <span>{row.pax} {t("columns.pax").toLowerCase()}</span>
          <span>{money(row.totalCents, locale)}</span>
          {row.departureStart ? (
            <span>{formatDate(row.departureStart, locale, { style: "short" })}</span>
          ) : null}
        </span>
      </button>
    </div>
  );

  const visibleColumns = columns.filter(
    (column) => column.key === "actions" || !hiddenColumns.includes(column.key),
  );
  const choosableColumns = columns.filter((column) => column.key !== "actions");

  const filtersActive = hasFilters(filters);
  const activeCounts = list.counts;

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <>
            <BookingsNav />
            <button
              type="button"
              onClick={query.reload}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              aria-label={t("actions.refresh")}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              {t("actions.export")}
            </button>
            <Link
              href="/admin/bookings/new"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Plus className="size-4" aria-hidden="true" />
              {t("actions.new")}
            </Link>
          </>
        }
      />

      <Panel className="mb-4" bodyClassName="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="me-1 font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("savedViews.title")}
          </span>
          {BUILT_IN_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => applyView(view)}
              aria-pressed={activeView === view.id}
              className={cn(
                "min-h-7 rounded-full px-2.5 font-sans text-[11px] font-medium",
                activeView === view.id
                  ? "bg-primary-soft text-primary"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {t(view.labelKey)}
            </button>
          ))}
          {savedViews
            .slice()
            .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
            .map((view) => (
            <span key={view.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => applySavedView(view.id)}
                aria-pressed={activeView === view.id}
                className={cn(
                  "inline-flex min-h-7 items-center gap-1 rounded-s-full px-2.5 font-sans text-[11px] font-medium",
                  activeView === view.id
                    ? "bg-primary-soft text-primary"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {view.pinned ? <Pin className="size-3" aria-hidden="true" /> : null}
                {view.name}
              </button>
              <button
                type="button"
                onClick={() => togglePinnedView(view.id)}
                aria-label={`${t(view.pinned ? "savedViews.unpin" : "savedViews.pin")} ${view.name}`}
                aria-pressed={Boolean(view.pinned)}
                className={cn(
                  "inline-flex min-h-7 items-center bg-muted px-1.5 hover:text-primary",
                  view.pinned ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Pin className="size-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => removeSavedView(view.id)}
                aria-label={`${t("savedViews.remove")} ${view.name}`}
                className="inline-flex min-h-7 items-center rounded-e-full bg-muted px-1.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={saveView} className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-8 flex-1 items-center gap-1.5 rounded-[var(--radius-control)] border border-dashed border-border px-2 sm:max-w-64">
            <Save className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">{t("savedViews.save")}</span>
            <input
              value={viewName}
              onChange={(event) => setViewName(event.target.value)}
              placeholder={t("savedViews.namePlaceholder")}
              className="min-h-8 w-full bg-transparent font-sans text-xs focus-visible:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={!viewName.trim()}
            className="min-h-8 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-45"
          >
            {t("savedViews.save")}
          </button>
          <span className="font-sans text-[11px] text-muted-foreground">{t("savedViews.hint")}</span>
        </form>

        <div className="border-t border-border pt-3">
          <div className="flex flex-wrap items-end gap-2">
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
            <label className="flex flex-col gap-1">
              <span className="font-sans text-[11px] font-semibold text-muted-foreground">
                {t("filters.channel")}
              </span>
              <select
                value={filters.channel?.[0] ?? ""}
                onChange={(event) =>
                  patchFilters({
                    channel: event.target.value
                      ? [event.target.value as AdminBookingChannel]
                      : undefined,
                  })
                }
                className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
              >
                <option value="">{t("filters.any")}</option>
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {t(`channel.${channel}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-sans text-[11px] font-semibold text-muted-foreground">
                {t("filters.payment")}
              </span>
              <select
                value={filters.payment ?? ""}
                onChange={(event) =>
                  patchFilters({
                    payment: (event.target.value || undefined) as AdminBookingPaymentState | undefined,
                  })
                }
                className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
              >
                <option value="">{t("filters.any")}</option>
                {PAYMENT_STATES.map((state) => (
                  <option key={state} value={state}>
                    {t(`paymentState.${state}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-40 flex-col gap-1">
              <span className="font-sans text-[11px] font-semibold text-muted-foreground">
                {t("filters.tour")}
              </span>
              <select
                value={filters.tourId ?? ""}
                onChange={(event) =>
                  patchFilters({ tourId: event.target.value || undefined })
                }
                className="min-h-9 max-w-56 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
              >
                <option value="">{t("filters.any")}</option>
                {options.tours.map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.title[locale === "fa" ? "fa" : "en"]}
                  </option>
                ))}
              </select>
            </label>
            {filtersActive ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
              >
                <FilterX className="size-3.5" aria-hidden="true" />
                {t("filters.clear")}
              </button>
            ) : null}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => patchFilters({ status: undefined })}
              aria-pressed={!filters.status || filters.status.length === 0}
              className={cn(
                "min-h-7 rounded-full px-2.5 font-sans text-[11px] font-medium",
                !filters.status || filters.status.length === 0
                  ? "bg-primary-soft text-primary"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {t("filters.allStatuses")} ·{" "}
              {activeCounts.find((count) => count.status === "all")?.count ?? 0}
            </button>
            {BOOKING_STATUS_ORDER.map((status) => {
              const count = activeCounts.find((item) => item.status === status)?.count ?? 0;
              const pressed = (filters.status ?? []).includes(status as Status);
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleStatus(status as Status)}
                  aria-pressed={pressed}
                  className={cn(
                    "inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 font-sans text-[11px] font-medium",
                    pressed
                      ? "bg-primary-soft text-primary"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`status.${status}`)}
                  <span className="tabular opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Panel>

      <Panel
        bodyClassName="flex flex-col gap-3"
        title={t("table.title")}
        subtitle={t("table.summary", {
          count: list.filteredTotal,
          amount: money(list.totalCents, locale),
        })}
      >
        {list.rows.length === 0 ? (
          <EmptyState
            icon={<X className="size-5" aria-hidden="true" />}
            title={t("table.emptyTitle")}
            lede={t("table.emptyLede")}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-border bg-muted/30 px-2.5 py-2">
              <span className="font-sans text-xs font-medium" role="status" aria-live="polite">
                {notice ?? t("bulk.selected", { count: selectedRows.length })}
              </span>
              {selectedRows.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-card px-2 font-sans text-[11px]">
                    <span className="sr-only">{t("bulk.statusLabel")}</span>
                    <select
                      value={bulkStatus}
                      onChange={(event) => setBulkStatus(event.target.value as Status)}
                      aria-label={t("bulk.statusLabel")}
                      className="min-h-8 bg-transparent py-0 font-sans text-[11px] focus-visible:outline-none"
                    >
                      {BOOKING_STATUS_ORDER.map((status) => (
                        <option key={status} value={status}>
                          {t(`status.${status}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={applyBulkStatus}
                    disabled={bulkBusy}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-primary px-2.5 font-sans text-[11px] font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-50"
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    {t("bulk.apply")}
                  </button>
                  <button
                    type="button"
                    onClick={sendReminder}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
                  >
                    <Mail className="size-3.5" aria-hidden="true" />
                    {t("bulk.reminder")}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCsv(selectedRows, "karvan-bookings-selected.csv")}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    {t("bulk.export")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected([]);
                      setNotice(null);
                    }}
                    className="min-h-8 rounded-full px-2 font-sans text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {t("bulk.clear")}
                  </button>
                </div>
              ) : null}
              <details className="relative ms-auto">
                <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded-full border border-border bg-card px-2.5 font-sans text-[11px] font-semibold hover:bg-muted [&::-webkit-details-marker]:hidden">
                  <Columns3 className="size-3.5" aria-hidden="true" />
                  {t("columns.chooser")}
                </summary>
                <div className="absolute end-0 top-9 z-30 w-48 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-lg">
                  <ul className="flex flex-col gap-1">
                    {choosableColumns.map((column) => (
                      <li key={column.key}>
                        <label className="flex min-h-7 cursor-pointer items-center gap-2 rounded px-1.5 font-sans text-xs hover:bg-muted">
                          <input
                            type="checkbox"
                            checked={!hiddenColumns.includes(column.key)}
                            onChange={() => toggleColumn(column.key)}
                            className="size-3.5 accent-[var(--primary)]"
                          />
                          {column.header}
                        </label>
                      </li>
                    ))}
                  </ul>
                  {hiddenColumns.length > 0 ? (
                    <button
                      type="button"
                      onClick={resetColumns}
                      className="mt-1.5 min-h-7 w-full rounded-full border border-border px-2 font-sans text-[11px] font-semibold hover:bg-muted"
                    >
                      {t("columns.reset")}
                    </button>
                  ) : null}
                </div>
              </details>
            </div>
            <DataTable
              label={t("table.title")}
              rows={pageRows}
              columns={visibleColumns}
              getRowKey={(row) => row.id}
              onRowClick={(row) => setPeekRef(row.ref)}
              renderCard={card}
              selection={{
                selectedKeys: pageSelectedIds,
                pageKeys: pageRows.map((row) => row.id),
                onToggleRow: toggleRow,
                onTogglePage: togglePage,
                labels: { selectAll: t("columns.selectAll"), selectRow: t("columns.selectRow") },
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p className="font-sans text-[11px] text-muted-foreground tabular">
                {t("table.range", {
                  from: rangeFrom,
                  to: rangeTo,
                  total: list.rows.length,
                })}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPage(Math.max(1, currentPage - 1));
                    setSelected([]);
                  }}
                  disabled={currentPage === 1}
                  className="min-h-8 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-45"
                >
                  {t("table.prev")}
                </button>
                <span className="font-sans text-[11px] text-muted-foreground tabular">
                  {t("table.page", { page: currentPage, pages: pageCount })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPage(Math.min(pageCount, currentPage + 1));
                    setSelected([]);
                  }}
                  disabled={currentPage === pageCount}
                  className="min-h-8 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-45"
                >
                  {t("table.next")}
                </button>
              </div>
            </div>
          </>
        )}
        {list.rows.length > 0 ? (
          <p className="font-sans text-[11px] text-muted-foreground">{t("table.hint")}</p>
        ) : null}
      </Panel>

      {peekRef ? <BookingPeek innerRef={peekRef} onClose={() => setPeekRef(null)} /> : null}
    </>
  );
}

function BookingPeek({ innerRef, onClose }: { innerRef: string; onClose: () => void }) {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const query = useAdminQuery<AdminBookingDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.bookings.byRef(innerRef);
  }, [hydrated, innerRef]);

  const detail = query.data;
  const succeeded = detail
    ? detail.payments.filter((payment) => payment.status === "succeeded").length
    : 0;

  return (
    <div className="fixed inset-0 z-[55] flex justify-end">
      <button
        type="button"
        aria-label={t("peek.close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t("peek.title")}
        className="relative flex h-full w-full max-w-md flex-col overflow-y-auto border-s border-border bg-card shadow-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
          <div className="min-w-0">
            <p className="font-sans text-[11px] uppercase tracking-wide text-muted-foreground">
              {t("peek.title")}
            </p>
            <p className="truncate font-mono text-sm font-semibold">{innerRef}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("peek.close")}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {query.loading ? (
          <p className="px-4 py-8 font-sans text-sm text-muted-foreground">{t("peek.loading")}</p>
        ) : query.error ? (
          <div className="p-4">
            <ErrorPanel onRetry={query.reload} />
          </div>
        ) : !detail ? (
          <p className="px-4 py-8 font-sans text-sm text-muted-foreground">{t("notFound")}</p>
        ) : (
          <div className="flex flex-col gap-4 px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <StatusPill kind="booking" status={detail.row.status} />
              <span className="font-sans text-xs text-muted-foreground">
                {formatRelative(detail.row.createdAt, locale)}
              </span>
            </div>

            <section aria-label={t("peek.customer")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.customer")}
              </h3>
              <p className="mt-1 font-sans text-sm font-medium">{detail.customer.name}</p>
              <p className="font-sans text-xs text-muted-foreground">{detail.customer.email}</p>
            </section>

            <section aria-label={t("peek.trip")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.trip")}
              </h3>
              <p className="mt-1 font-sans text-sm">{detail.tour.title[locale === "fa" ? "fa" : "en"]}</p>
              <p className="font-sans text-xs text-muted-foreground">
                {detail.departure
                  ? formatDate(detail.departure.startDate, locale)
                  : t("columns.noDeparture")}
                {detail.departure
                  ? ` · ${t("calendar.seats", {
                      sold: detail.departure.sold,
                      capacity: detail.departure.capacity,
                    })}`
                  : ""}
              </p>
            </section>

            <section aria-label={t("peek.amounts")} className="rounded-[var(--radius-card)] border border-border bg-muted/30 p-3">
              <dl className="grid grid-cols-1 gap-1.5 font-sans text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.total")}</dt>
                  <dd className="tabular">{money(detail.row.totalCents, locale)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.paid")}</dt>
                  <dd className="tabular">{money(detail.row.paidCents, locale)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.balance")}</dt>
                  <dd className={cn("tabular", detail.row.balanceCents > 0 && "font-semibold text-warning")}>
                    {money(detail.row.balanceCents, locale)}
                  </dd>
                </div>
              </dl>
            </section>

            <section aria-label={t("peek.travelers")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.travelers")}
              </h3>
              <p className="mt-1 font-sans text-sm">
                {t("peek.party", {
                  adults: detail.row.adults,
                  children: detail.row.children,
                  infants: detail.row.infants,
                })}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {t("peek.paymentLines", { count: succeeded })}
              </p>
            </section>

            <Link
              href={`/admin/bookings/${detail.row.ref}`}
              className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              {t("peek.openFull")}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
