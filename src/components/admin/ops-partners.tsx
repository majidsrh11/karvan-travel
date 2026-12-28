"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type {
  AdminAgentList,
  AdminAgentRow,
  AdminGuideList,
  AdminGuideRow,
  AdminSupplierDetail,
  AdminSupplierList,
  AdminSupplierRow,
} from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, useDebounced, useHydrated } from "./opsutil";
import type { DataTableColumn } from "./data-table";

export function SuppliersListView() {
  const t = useTranslations("admin.ops.suppliers");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminSupplierList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.suppliers.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.name, r.type, r.destinationName].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminSupplierRow>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortValue: (r) => r.name,
      render: (r) => (
        <Link href={`/admin/suppliers/${r.id}`} className="font-medium hover:text-primary">{r.name}</Link>
      ),
    },
    { key: "type", header: t("columns.type"), sortValue: (r) => r.type, render: (r) => <span className="text-xs capitalize">{r.type}</span> },
    { key: "destination", header: t("columns.destination"), sortValue: (r) => r.destinationName, render: (r) => r.destinationName },
    { key: "rating", header: t("columns.rating"), align: "end", sortValue: (r) => r.rating, render: (r) => <span className="tabular">{r.rating.toFixed(1)}</span> },
    { key: "terms", header: t("columns.terms"), sortValue: (r) => r.paymentTerms, render: (r) => <span className="text-xs">{r.paymentTerms}</span> },
    { key: "contract", header: t("columns.contract"), sortValue: (r) => r.contractEnds, render: (r) => <span className="text-xs">{r.contractEnds}</span> },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={t("lede")}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      kpis={
        data
          ? [
              { label: t("kpis.total"), value: formatNumber(data.kpis.total, locale) },
              { label: t("kpis.active"), value: formatNumber(data.kpis.active, locale) },
              { label: t("kpis.hotel"), value: formatNumber(data.kpis.hotel, locale) },
              { label: t("kpis.expiring"), value: formatNumber(data.kpis.expiring, locale) },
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

export function SupplierDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.ops.suppliers");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminSupplierDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.suppliers.byId(id);
  }, [hydrated, id]);
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;
  const s = query.data.supplier;
  return (
    <>
      <PageHeader
        title={s.name}
        lede={`${s.type} · ${s.destinationName}`}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/suppliers")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("detail.back")}
          </button>
        }
      />
      <Panel bodyClassName="flex flex-col gap-2 font-sans text-sm">
        <p><span className="text-muted-foreground">{t("detail.contact")}: </span>{s.contactEmail}</p>
        <p><span className="text-muted-foreground">{t("detail.rating")}: </span>{s.rating.toFixed(1)}</p>
        <p><span className="text-muted-foreground">{t("detail.terms")}: </span>{s.paymentTerms}</p>
        <p><span className="text-muted-foreground">{t("detail.contract")}: </span>{s.contractEnds}</p>
        <p><span className="text-muted-foreground">{t("detail.status")}: </span>{s.active ? t("detail.active") : t("detail.inactive")}</p>
        <p><span className="text-muted-foreground">{t("detail.payouts")}: </span>{formatPrice(query.data.payoutsCents, { locale, currency: "USD" })}</p>
      </Panel>
    </>
  );
}

export function GuidesListView() {
  const t = useTranslations("admin.ops.guides");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminGuideList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.guides.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.name, r.destinationName, r.languages.join(" ")].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminGuideRow>[] = [
    { key: "name", header: t("columns.name"), sortValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "destination", header: t("columns.destination"), sortValue: (r) => r.destinationName, render: (r) => r.destinationName },
    { key: "languages", header: t("columns.languages"), render: (r) => <span className="text-xs uppercase">{r.languages.join(", ")}</span> },
    { key: "rating", header: t("columns.rating"), align: "end", sortValue: (r) => r.rating, render: (r) => <span className="tabular">{r.rating.toFixed(1)}</span> },
    { key: "trips", header: t("columns.trips"), align: "end", sortValue: (r) => r.tripsLed, render: (r) => formatNumber(r.tripsLed, locale) },
    { key: "upcoming", header: t("columns.upcoming"), render: (r) => <span className="text-xs">{r.upcomingTrips.length}</span> },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={t("lede")}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      kpis={
        data
          ? [
              { label: t("kpis.total"), value: formatNumber(data.kpis.total, locale) },
              { label: t("kpis.active"), value: formatNumber(data.kpis.active, locale) },
              { label: t("kpis.avgRating"), value: data.kpis.avgRating.toFixed(2) },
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

export function AgentsListView() {
  const t = useTranslations("admin.ops.agents");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminAgentList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.agents.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.name, r.company].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminAgentRow>[] = [
    { key: "name", header: t("columns.name"), sortValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "company", header: t("columns.company"), sortValue: (r) => r.company, render: (r) => r.company },
    { key: "commission", header: t("columns.commission"), align: "end", sortValue: (r) => r.commissionPercent, render: (r) => `${r.commissionPercent}%` },
    { key: "bookings", header: t("columns.bookings"), align: "end", sortValue: (r) => r.bookingsCount, render: (r) => formatNumber(r.bookingsCount, locale) },
    { key: "pending", header: t("columns.pending"), align: "end", sortValue: (r) => r.payoutPendingCents, render: (r) => formatPrice(r.payoutPendingCents, { locale, currency: "USD" }) },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={t("lede")}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      kpis={
        data
          ? [
              { label: t("kpis.total"), value: formatNumber(data.kpis.total, locale) },
              { label: t("kpis.active"), value: formatNumber(data.kpis.active, locale) },
              { label: t("kpis.pending"), value: formatPrice(data.kpis.payoutPendingCents, { locale, currency: "USD" }) },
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
