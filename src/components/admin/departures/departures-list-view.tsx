"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Download, Eye, FilterX, Plus, RefreshCw, Save, Trash2, Users, X } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber } from "@/lib/format";
import type {
  AdminDepartureCapacityState,
  AdminDepartureDetail,
  AdminDepartureFilters,
  AdminDepartureList,
  AdminDepartureOptions,
  AdminDepartureRow,
} from "@/lib/schemas/admin";
import type { DepartureStatus } from "@/lib/schemas";
import { useAdminDeparturesUi } from "@/stores/admin-departures-store";
import { cn } from "@/lib/cn";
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
import {
  CapacityBar,
  DeparturesNav,
  getClientSnapshot,
  getServerSnapshot,
  money,
  subscribeNoop,
} from "./shared";

const STATUS_ORDER: DepartureStatus[] = [
  "guaranteed",
  "few-seats",
  "sold-out",
  "waitlist",
  "on-request",
];

const CAPACITY_STATES: AdminDepartureCapacityState[] = ["open", "few", "full"];
/** Every departure row is rendered at once only after paging; 25 keeps the page short (L-052). */
const PAGE_SIZE = 25;

function hasFilters(filters: AdminDepartureFilters): boolean {
  return Object.values(filters).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined && value !== "",
  );
}

export function DeparturesListView() {
  const t = useTranslations("admin.departures");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [filters, setFilters] = React.useState<AdminDepartureFilters>({});
  const [searchInput, setSearchInput] = React.useState("");
  const [peekId, setPeekId] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [viewName, setViewName] = React.useState("");
  const savedViews = useAdminDeparturesUi((state) => state.savedViews);
  const addSavedView = useAdminDeparturesUi((state) => state.addSavedView);
  const removeSavedView = useAdminDeparturesUi((state) => state.removeSavedView);

  const filterKey = JSON.stringify(filters);
  const query = useAdminQuery<{ list: AdminDepartureList; options: AdminDepartureOptions } | null>(
    async () => {
      if (!hydrated) return null;
      const [list, options] = await Promise.all([
        api.admin.departures.list(filters),
        api.admin.departures.options(),
      ]);
      return { list, options };
    },
    [hydrated, filterKey],
  );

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

  function patchFilters(patch: Partial<AdminDepartureFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  }

  function toggleStatus(status: DepartureStatus) {
    const current = filters.status ?? [];
    const next = current.includes(status)
      ? current.filter((value) => value !== status)
      : [...current, status];
    patchFilters({ status: next.length > 0 ? next : undefined });
  }

  function clearFilters() {
    setFilters({});
    setSearchInput("");
    setPage(1);
  }

  function applySavedView(viewId: string) {
    const view = savedViews.find((item) => item.id === viewId);
    if (!view) return;
    setFilters(view.filters);
    setSearchInput(view.filters.search ?? "");
    setPage(1);
  }

  function saveView(event: React.FormEvent) {
    event.preventDefault();
    if (!viewName.trim()) return;
    addSavedView(viewName, filters);
    setViewName("");
  }

  function exportCsv() {
    const lines = [
      "id,tour,destination,start,capacity,sold,remaining,status,guide,bookings,revenueCents",
      ...list.rows.map((row) =>
        [
          row.id,
          row.tourTitle.en.replace(/,/g, " "),
          row.destinationName.en.replace(/,/g, " "),
          row.startDate,
          row.capacity,
          row.sold,
          row.remaining,
          row.status,
          row.guideName ?? "",
          row.bookingCount,
          row.revenueCents,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "karvan-departures.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const pageCount = Math.max(1, Math.ceil(list.rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = list.rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const rangeFrom = list.rows.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeTo = Math.min(list.rows.length, currentPage * PAGE_SIZE);
  const filtersActive = hasFilters(filters);

  const columns: DataTableColumn<AdminDepartureRow>[] = [
    {
      key: "dates",
      header: t("columns.dates"),
      className: "whitespace-nowrap",
      sortValue: (row) => row.startDate,
      render: (row) => (
        <Link
          href={`/admin/departures/${row.id}`}
          onClick={(event) => event.stopPropagation()}
          className="flex flex-col text-primary underline-offset-2 hover:underline"
        >
          <span className="font-sans text-xs font-semibold">
            {formatDate(row.startDate, locale, { style: "short" })}
          </span>
          <span className="font-sans text-[11px] text-muted-foreground">
            {t("columns.dayCount", { count: row.durationDays })}
          </span>
        </Link>
      ),
    },
    {
      key: "tour",
      header: t("columns.tour"),
      sortValue: (row) => row.tourTitle.en,
      render: (row) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.tourTitle[locale === "fa" ? "fa" : "en"]}</span>
          <span className="truncate text-[11px] text-muted-foreground">
            {row.destinationName[locale === "fa" ? "fa" : "en"]}
          </span>
        </span>
      ),
    },
    {
      key: "guide",
      header: t("columns.guide"),
      sortValue: (row) => row.guideName ?? "",
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {row.guideName ?? t("columns.noGuide")}
        </span>
      ),
    },
    {
      key: "seats",
      header: t("columns.seats"),
      align: "end",
      sortValue: (row) => row.sold,
      render: (row) => (
        <span className="flex w-28 flex-col items-end gap-1">
          <span className="whitespace-nowrap font-sans text-xs tabular">
            {t("columns.seatCount", { sold: row.sold, capacity: row.capacity })}
          </span>
          <CapacityBar row={row} />
        </span>
      ),
    },
    {
      key: "remaining",
      header: t("columns.remaining"),
      align: "end",
      sortValue: (row) => row.remaining,
      render: (row) => (
        <span
          className={cn(
            "whitespace-nowrap font-sans text-xs tabular",
            row.remaining === 0 ? "font-semibold text-destructive" : row.remaining <= 3 && "text-warning",
          )}
        >
          {row.remaining === 0 ? t("columns.full") : formatNumber(row.remaining, locale)}
        </span>
      ),
    },
    {
      key: "bookings",
      header: t("columns.bookings"),
      align: "end",
      sortValue: (row) => row.bookingCount,
      render: (row) => (
        <span className="whitespace-nowrap font-sans text-xs tabular">
          {formatNumber(row.bookingCount, locale)}
          <span className="text-muted-foreground"> · {formatNumber(row.paxCount, locale)}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: t("columns.status"),
      sortValue: (row) => row.status,
      render: (row) => <StatusPill kind="departure" status={row.status} />,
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
            setPeekId(row.id);
          }}
          aria-label={`${t("columns.open")} ${formatDate(row.startDate, locale, { style: "short" })}`}
          className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          <Eye className="size-4" aria-hidden="true" />
        </button>
      ),
    },
  ];

  const card = (row: AdminDepartureRow) => (
    <button
      type="button"
      onClick={() => setPeekId(row.id)}
      className="flex w-full flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-card p-3.5 text-start shadow-sm"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-sans text-xs font-semibold">
          {formatDate(row.startDate, locale, { style: "short" })}
        </span>
        <StatusPill kind="departure" status={row.status} />
      </span>
      <span className="block truncate font-sans text-sm font-medium">
        {row.tourTitle[locale === "fa" ? "fa" : "en"]}
      </span>
      <span className="flex flex-wrap gap-x-3 gap-y-1 font-sans text-xs text-muted-foreground">
        <span>{t("columns.seatCount", { sold: row.sold, capacity: row.capacity })}</span>
        <span>{t("columns.remainingCount", { count: row.remaining })}</span>
        <span>{t("columns.bookingCount", { count: row.bookingCount })}</span>
      </span>
      <CapacityBar row={row} />
    </button>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <>
            <DeparturesNav />
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              {t("actions.export")}
            </button>
            <button
              type="button"
              onClick={query.reload}
              aria-label={t("actions.refresh")}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
            <Link
              href="/admin/departures/new"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Plus className="size-4" aria-hidden="true" />
              {t("actions.new")}
            </Link>
          </>
        }
      />

      <Panel className="mb-4" bodyClassName="flex flex-col gap-3">
        <div className="flex flex-col gap-2 border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("savedViews.title")}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              aria-pressed={!filtersActive}
              className={cn(
                "min-h-7 rounded-full px-2.5 font-sans text-[11px] font-medium",
                !filtersActive
                  ? "bg-primary-soft text-primary"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {t("filters.allStatuses")}
            </button>
            {savedViews.map((view) => (
              <span key={view.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => applySavedView(view.id)}
                  className="min-h-7 rounded-s-full bg-muted px-2.5 font-sans text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {view.name}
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
                name="departure-view-name"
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
        </div>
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
          <label className="flex min-w-40 flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("filters.tour")}
            </span>
            <select
              value={filters.tourId ?? ""}
              onChange={(event) => patchFilters({ tourId: event.target.value || undefined })}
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
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("filters.capacity")}
            </span>
            <select
              value={filters.capacity ?? ""}
              onChange={(event) =>
                patchFilters({
                  capacity: (event.target.value || undefined) as
                    | AdminDepartureCapacityState
                    | undefined,
                })
              }
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              <option value="">{t("filters.any")}</option>
              {CAPACITY_STATES.map((state) => (
                <option key={state} value={state}>
                  {t(`capacity.${state}`)}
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

        <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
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
            {t("filters.allStatuses")} · {list.counts.find((count) => count.status === "all")?.count ?? 0}
          </button>
          {STATUS_ORDER.map((status) => {
            const count = list.counts.find((item) => item.status === status)?.count ?? 0;
            const pressed = (filters.status ?? []).includes(status);
            return (
              <button
                key={status}
                type="button"
                onClick={() => toggleStatus(status)}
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
      </Panel>

      <Panel
        bodyClassName="flex flex-col gap-3"
        title={t("table.title")}
        subtitle={t("table.summary", {
          count: list.filteredTotal,
          seats: `${list.soldTotal}/${list.capacityTotal}`,
          amount: money(list.revenueCents, locale),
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
            <DataTable
              label={t("table.title")}
              rows={pageRows}
              columns={columns}
              getRowKey={(row) => row.id}
              onRowClick={(row) => setPeekId(row.id)}
              renderCard={card}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p className="font-sans text-[11px] text-muted-foreground tabular">
                {t("table.range", { from: rangeFrom, to: rangeTo, total: list.rows.length })}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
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
                  onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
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

      {peekId ? <DeparturePeek id={peekId} onClose={() => setPeekId(null)} /> : null}
    </>
  );
}

function DeparturePeek({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTranslations("admin.departures");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const query = useAdminQuery<AdminDepartureDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.departures.byId(id);
  }, [hydrated, id]);

  const detail = query.data;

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
            <p className="truncate font-sans text-sm font-semibold">
              {detail
                ? detail.tour.title[locale === "fa" ? "fa" : "en"]
                : t("peek.loading")}
            </p>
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
              <StatusPill kind="departure" status={detail.row.status} />
              <span className="font-sans text-xs text-muted-foreground">
                {formatDate(detail.row.startDate, locale, { style: "short" })} –{" "}
                {formatDate(detail.row.endDate, locale, { style: "short" })}
              </span>
            </div>

            <section aria-label={t("peek.capacity")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.capacity")}
              </h3>
              <p className="mt-1 font-display text-lg tabular">
                {t("columns.seatCount", {
                  sold: detail.row.sold,
                  capacity: detail.row.capacity,
                })}
              </p>
              <CapacityBar row={detail.row} className="mt-1 h-2" />
              <dl className="mt-2 flex flex-col gap-1 font-sans text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{t("peek.remaining")}</dt>
                  <dd className="tabular">{formatNumber(detail.row.remaining, locale)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{t("peek.held")}</dt>
                  <dd className="tabular">{formatNumber(detail.row.held, locale)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{t("peek.waitlist")}</dt>
                  <dd className="tabular">{formatNumber(detail.row.waitlist, locale)}</dd>
                </div>
              </dl>
            </section>

            <section aria-label={t("peek.guests")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.guests")}
              </h3>
              <p className="mt-1 flex items-center gap-1.5 font-sans text-sm">
                <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {t("peek.party", {
                  adults: detail.party.adults,
                  children: detail.party.children,
                  infants: detail.party.infants,
                })}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {t("peek.bookings", { count: detail.bookings.length })} ·{" "}
                {money(detail.row.revenueCents, locale)}
              </p>
            </section>

            <section aria-label={t("peek.trip")}>
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("peek.trip")}
              </h3>
              <p className="mt-1 font-sans text-sm">{detail.tour.title[locale === "fa" ? "fa" : "en"]}</p>
              <p className="font-sans text-xs text-muted-foreground">
                {detail.destination?.name[locale === "fa" ? "fa" : "en"] ?? t("columns.noDestination")}
                {" · "}
                {t("columns.dayCount", { count: detail.tour.durationDays })}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {detail.guide?.name ?? t("columns.noGuide")}
              </p>
            </section>

            <Link
              href={`/admin/departures/${detail.row.id}`}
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
