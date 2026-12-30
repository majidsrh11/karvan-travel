"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  Archive,
  Check,
  Copy,
  Edit3,
  Eye,
  FilterX,
  Globe,
  Grid3x3,
  List as ListIcon,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminTourFilters, AdminTourList } from "@/lib/schemas/admin";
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
import { subscribeNoop, getClientSnapshot, getServerSnapshot, STYLE_OPTIONS } from "./shared";

const PAGE_SIZE = 25;

export function ToursListView() {
  const t = useTranslations("admin.tours");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [filters, setFilters] = React.useState<AdminTourFilters>({});
  const [searchInput, setSearchInput] = React.useState("");
  const [view, setView] = React.useState<"table" | "grid">("table");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [editingPrice, setEditingPrice] = React.useState<string | null>(null);
  const [priceInput, setPriceInput] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);

  const filterKey = JSON.stringify(filters);
  const query = useAdminQuery<AdminTourList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.tours.list(filters);
  }, [hydrated, filterKey]);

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

  const data = query.data;

  function patchFilters(patch: Partial<AdminTourFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  }

  function clearFilters() {
    setFilters({});
    setSearchInput("");
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(
    (value) => value !== undefined && value !== "",
  );

  const pageCount = Math.max(1, Math.ceil(data.rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = data.rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const rangeFrom = data.rows.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeTo = Math.min(data.rows.length, currentPage * PAGE_SIZE);

  async function togglePublish(id: string, published: boolean) {
    setBusy(id);
    try {
      await api.admin.tours.update(id, { published });
      query.reload();
    } finally {
      setBusy(null);
    }
  }

  async function duplicate(id: string) {
    setBusy(id);
    try {
      const copy = await api.admin.tours.duplicate(id);
      query.reload();
      // navigate to the copy's overview
      router.push(`/admin/tours/${copy.id}`);
    } finally {
      setBusy(null);
    }
  }

  async function archive(id: string) {
    setBusy(id);
    try {
      await api.admin.tours.archive(id);
      query.reload();
    } finally {
      setBusy(null);
    }
  }

  async function savePrice(id: string) {
    const cents = Math.round(Number(priceInput) * 100);
    if (!Number.isFinite(cents) || cents < 0) return;
    setBusy(id);
    try {
      await api.admin.tours.update(id, { basePriceCents: cents });
      setEditingPrice(null);
      query.reload();
    } finally {
      setBusy(null);
    }
  }

  async function bulkPublish(published: boolean) {
    setBusy("bulk");
    try {
      await Promise.all(
        Array.from(selected).map((id) => api.admin.tours.update(id, { published })),
      );
      setSelected(new Set());
      query.reload();
    } finally {
      setBusy(null);
    }
  }

  const columns: DataTableColumn<(typeof data.rows)[number]>[] = [
    {
      key: "select",
      header: "",
      render: (row) => (
        <input
          type="checkbox"
          checked={selected.has(row.id)}
          onChange={(event) => {
            setSelected((prev) => {
              const next = new Set(prev);
              if (event.target.checked) next.add(row.id);
              else next.delete(row.id);
              return next;
            });
          }}
          aria-label={row.title.en}
          className="accent-[var(--primary)]"
        />
      ),
    },
    {
      key: "title",
      header: t("columns.title"),
      sortValue: (row) => row.title.en,
      render: (row) => (
        <Link
          href={`/admin/tours/${row.id}`}
          className="flex min-w-0 flex-col"
        >
          <span className="truncate font-medium">{row.title[locale === "fa" ? "fa" : "en"]}</span>
          <span className="truncate text-[11px] text-muted-foreground">
            {row.slug} · {row.durationDays} {t("columns.days")}
          </span>
        </Link>
      ),
    },
    {
      key: "destination",
      header: t("columns.destination"),
      sortValue: (row) => row.destinationName.en,
      render: (row) => (
        <span className="block max-w-40 truncate text-xs">
          {row.destinationName[locale === "fa" ? "fa" : "en"]}
        </span>
      ),
    },
    {
      key: "style",
      header: t("columns.style"),
      sortValue: (row) => row.style,
      render: (row) => <span className="text-xs capitalize">{row.style}</span>,
    },
    {
      key: "price",
      header: t("columns.price"),
      align: "end",
      sortValue: (row) => row.basePriceCents,
      render: (row) => {
        if (editingPrice === row.id) {
          return (
            <span className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                step="1"
                value={priceInput}
                onChange={(event) => setPriceInput(event.target.value)}
                className="min-h-8 w-20 rounded border border-border bg-background px-1 text-xs tabular"
                onKeyDown={(event) => {
                  if (event.key === "Enter") void savePrice(row.id);
                  if (event.key === "Escape") setEditingPrice(null);
                }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => void savePrice(row.id)}
                className="text-xs font-semibold text-primary"
              >
                {t("actions.save")}
              </button>
            </span>
          );
        }
        return (
          <button
            type="button"
            onClick={() => {
              setEditingPrice(row.id);
              setPriceInput(String(row.basePriceCents / 100));
            }}
            className="font-sans text-xs tabular hover:underline"
          >
            {formatPrice(row.basePriceCents, { locale, currency: "USD" })}
          </button>
        );
      },
    },
    {
      key: "rating",
      header: t("columns.rating"),
      align: "end",
      sortValue: (row) => row.rating,
      render: (row) => (
        <span className="font-sans text-xs tabular">
          {row.rating > 0 ? row.rating.toFixed(1) : "—"}
        </span>
      ),
    },
    {
      key: "bookings",
      header: t("columns.bookings"),
      align: "end",
      sortValue: (row) => row.bookings,
      render: (row) => <span className="font-sans text-xs tabular">{formatNumber(row.bookings, locale)}</span>,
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
    {
      key: "status",
      header: t("columns.status"),
      sortValue: (row) => (row.published ? "published" : "draft"),
      render: (row) => (
        <StatusPill kind="booking" status={row.published ? "published" : "draft"} label={row.published ? t("status.published") : t("status.draft")} />
      ),
    },
    {
      key: "actions",
      header: "",
      align: "end",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/tours/${row.id}`}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={t("actions.view")}
          >
            <Eye className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/admin/tours/${row.id}/edit`}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={t("actions.edit")}
          >
            <Edit3 className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/tours/${row.slug}`}
            target="_blank"
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={t("actions.viewOnSite")}
          >
            <Globe className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => void togglePublish(row.id, !row.published)}
            disabled={busy === row.id}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-45"
            aria-label={row.published ? t("actions.unpublish") : t("actions.publish")}
          >
            {row.published ? <X className="size-4" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => void duplicate(row.id)}
            disabled={busy === row.id}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-45"
            aria-label={t("actions.duplicate")}
          >
            <Copy className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => void archive(row.id)}
            disabled={busy === row.id}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-45"
            aria-label={t("actions.archive")}
          >
            <Archive className="size-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const card = (row: (typeof data.rows)[number]) => (
    <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-card p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block truncate font-sans text-sm font-medium">
            {row.title[locale === "fa" ? "fa" : "en"]}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {row.destinationName[locale === "fa" ? "fa" : "en"]} · {row.durationDays} {t("columns.days")}
          </span>
        </span>
        <StatusPill kind="booking" status={row.published ? "published" : "draft"} label={row.published ? t("status.published") : t("status.draft")} />
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-sans text-xs text-muted-foreground">
        <span>{formatPrice(row.basePriceCents, { locale, currency: "USD" })}</span>
        <span>{formatNumber(row.bookings, locale)} {t("columns.bookings")}</span>
        <span>{row.rating > 0 ? row.rating.toFixed(1) : "—"} ★</span>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <>
            <Link
              href="/admin/tours/new"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("actions.new")}
            </Link>
            <button
              type="button"
              onClick={query.reload}
              aria-label={t("actions.refresh")}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
            <div className="inline-flex rounded-full border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => setView("table")}
                aria-pressed={view === "table"}
                aria-label={t("views.table")}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-full",
                  view === "table" ? "bg-primary-soft text-primary" : "text-muted-foreground",
                )}
              >
                <ListIcon className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label={t("views.grid")}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-full",
                  view === "grid" ? "bg-primary-soft text-primary" : "text-muted-foreground",
                )}
              >
                <Grid3x3 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { key: "total", value: data.kpis.total },
          { key: "published", value: data.kpis.published },
          { key: "draft", value: data.kpis.draft },
          { key: "premium", value: data.kpis.premium },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`kpis.${item.key}`)}
            </p>
            <p className="mt-1 font-display text-2xl tabular">{formatNumber(item.value, locale)}</p>
          </div>
        ))}
      </div>

      <Panel className="mb-4" bodyClassName="flex flex-col gap-3">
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
              {t("filters.status")}
            </span>
            <select
              value={filters.published === undefined ? "" : filters.published ? "published" : "draft"}
              onChange={(event) => {
                const value = event.target.value;
                patchFilters({
                  published:
                    value === "" ? undefined : value === "published",
                });
              }}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              <option value="">{t("filters.all")}</option>
              <option value="published">{t("filters.published")}</option>
              <option value="draft">{t("filters.draft")}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("filters.style")}
            </span>
            <select
              value={filters.style ?? ""}
              onChange={(event) => patchFilters({ style: event.target.value || undefined })}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              <option value="">{t("filters.any")}</option>
              {STYLE_OPTIONS.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </label>
          {hasFilters ? (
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

        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="font-sans text-xs text-muted-foreground">
              {t("bulk.selected", { count: selected.size })}
            </span>
            <button
              type="button"
              onClick={() => void bulkPublish(true)}
              disabled={busy === "bulk"}
              className="min-h-8 rounded-full bg-primary-soft px-3 font-sans text-xs font-semibold text-primary hover:brightness-105 disabled:opacity-45"
            >
              {t("bulk.publish")}
            </button>
            <button
              type="button"
              onClick={() => void bulkPublish(false)}
              disabled={busy === "bulk"}
              className="min-h-8 rounded-full bg-muted px-3 font-sans text-xs font-semibold hover:bg-muted/80 disabled:opacity-45"
            >
              {t("bulk.unpublish")}
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="min-h-8 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              {t("bulk.clear")}
            </button>
          </div>
        ) : null}
      </Panel>

      <Panel
        bodyClassName="flex flex-col gap-3"
        title={t("table.title")}
        subtitle={t("table.summary", {
          count: data.filteredTotal,
          published: data.kpis.published,
        })}
      >
        {data.rows.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" aria-hidden="true" />}
            title={t("table.emptyTitle")}
            lede={t("table.emptyLede")}
          />
        ) : view === "table" ? (
          <>
            <DataTable
              label={t("table.title")}
              rows={pageRows}
              columns={columns}
              getRowKey={(row) => row.id}
              renderCard={card}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p className="font-sans text-[11px] text-muted-foreground tabular">
                {t("table.range", { from: rangeFrom, to: rangeTo, total: data.rows.length })}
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
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pageRows.map((row) => (
              <div key={row.id}>{card(row)}</div>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
