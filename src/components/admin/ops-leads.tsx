"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft, ArrowRight, Handshake } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminLeadDetail, AdminLeadList, AdminLeadRow } from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, useDebounced, useHydrated } from "./opsutil";
import type { DataTableColumn } from "./data-table";

const STAGE_ORDER: AdminLeadRow["stage"][] = [
  "new",
  "contacted",
  "proposal-sent",
  "negotiation",
  "won",
  "lost",
];

export function LeadsListView() {
  const t = useTranslations("admin.ops.leads");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);

  const query = useAdminQuery<AdminLeadList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.leads.list();
  }, [hydrated]);

  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.name, r.email, r.destination, r.stage].join(" ").toLowerCase().includes(needle),
      )
    : [];

  const columns: DataTableColumn<AdminLeadRow>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortValue: (r) => r.name,
      render: (r) => (
        <Link href={`/admin/leads/${r.id}`} className="font-medium hover:text-primary">
          {r.name}
        </Link>
      ),
    },
    { key: "destination", header: t("columns.destination"), sortValue: (r) => r.destination, render: (r) => r.destination },
    { key: "stage", header: t("columns.stage"), sortValue: (r) => r.stage, render: (r) => <span className="text-xs capitalize">{r.stage.replace("-", " ")}</span> },
    { key: "travelers", header: t("columns.travelers"), align: "end", sortValue: (r) => r.travelers, render: (r) => formatNumber(r.travelers, locale) },
    { key: "value", header: t("columns.value"), align: "end", sortValue: (r) => r.valueCents, render: (r) => formatPrice(r.valueCents, { locale, currency: "USD" }) },
    { key: "owner", header: t("columns.owner"), sortValue: (r) => r.ownerName, render: (r) => <span className="truncate text-xs">{r.ownerName}</span> },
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
              { label: t("kpis.open"), value: formatNumber(data.kpis.open, locale) },
              { label: t("kpis.won"), value: formatNumber(data.kpis.won, locale) },
              { label: t("kpis.pipeline"), value: formatPrice(data.kpis.pipelineCents, { locale, currency: "USD" }) },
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

export function LeadDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.ops.leads");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminLeadDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.leads.byId(id);
  }, [hydrated, id]);

  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;

  const { lead, proposedDays, proposedTotalCents } = query.data;
  const stageIndex = STAGE_ORDER.indexOf(lead.stage);

  return (
    <>
      <PageHeader
        title={lead.name}
        lede={`${lead.destination} · ${t("detail.lede", { count: lead.travelers })}`}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/leads")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("detail.back")}
          </button>
        }
      />
      <Panel className="mb-4" title={t("detail.pipeline")} bodyClassName="flex flex-wrap items-center gap-2">
        {STAGE_ORDER.map((stage, i) => (
          <React.Fragment key={stage}>
            <span
              className={`rounded-full px-3 py-1 font-sans text-xs capitalize ${
                i === stageIndex ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"
              }`}
            >
              {stage.replace("-", " ")}
            </span>
            {i < STAGE_ORDER.length - 1 ? <ArrowRight className="size-3 text-muted-foreground" aria-hidden="true" /> : null}
          </React.Fragment>
        ))}
      </Panel>
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title={t("detail.request")} bodyClassName="flex flex-col gap-2 font-sans text-sm">
          <p><span className="text-muted-foreground">{t("detail.destination")}: </span>{lead.destination}</p>
          <p><span className="text-muted-foreground">{t("detail.email")}: </span>{lead.email}</p>
          <p><span className="text-muted-foreground">{t("detail.travelers")}: </span>{formatNumber(lead.travelers, locale)}</p>
          <p><span className="text-muted-foreground">{t("detail.budget")}: </span>{formatPrice(lead.budgetCents, { locale, currency: "USD" })}</p>
          <p><span className="text-muted-foreground">{t("detail.owner")}: </span>{lead.ownerName}</p>
        </Panel>
        <Panel title={t("detail.proposal")} bodyClassName="flex flex-col gap-3">
          <ol className="flex flex-col gap-2">
            {proposedDays.map((day) => (
              <li key={day.day} className="rounded-[var(--radius-control)] border border-border p-2.5">
                <p className="font-sans text-xs font-semibold">{t("detail.day", { n: day.day })} · {day.title}</p>
                <p className="font-sans text-xs text-muted-foreground">{day.detail}</p>
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="font-sans text-xs font-semibold uppercase text-muted-foreground">{t("detail.total")}</span>
            <span className="font-display text-xl tabular">{formatPrice(proposedTotalCents, { locale, currency: "USD" })}</span>
          </div>
          <p className="flex items-center gap-1.5 font-sans text-[11px] text-muted-foreground">
            <Handshake className="size-3.5" aria-hidden="true" /> {t("detail.proposalNote")}
          </p>
        </Panel>
      </div>
    </>
  );
}
