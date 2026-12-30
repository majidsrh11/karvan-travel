"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminReportsHub, AdminSettingsSection } from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { KpiStrip, useHydrated } from "./opsutil";
import { DataTable, type DataTableColumn } from "./data-table";

export function ReportsHubView() {
  const t = useTranslations("admin.ops.reports");
  const locale = useLocale();
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminReportsHub | null>(async () => {
    if (!hydrated) return null;
    return api.admin.reports.hub();
  }, [hydrated]);
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading || !query.data) return <LoadingPanel />;
  const data = query.data;

  const tourColumns: DataTableColumn<AdminReportsHub["topTours"][number]>[] = [
    { key: "title", header: t("columns.tour"), sortValue: (r) => r.title.en, render: (r) => <span className="font-medium">{r.title.en}</span> },
    { key: "bookings", header: t("columns.bookings"), align: "end", sortValue: (r) => r.bookings, render: (r) => formatNumber(r.bookings, locale) },
    { key: "revenue", header: t("columns.revenue"), align: "end", sortValue: (r) => r.revenueCents, render: (r) => formatPrice(r.revenueCents, { locale, currency: "USD" }) },
    { key: "rating", header: t("columns.rating"), align: "end", sortValue: (r) => r.rating, render: (r) => r.rating.toFixed(1) },
  ];

  return (
    <>
      <PageHeader title={t("title")} lede={t("lede")} />
      <KpiStrip
        items={[
          { label: t("kpis.revenue"), value: formatPrice(data.kpis.revenueCents, { locale, currency: "USD" }) },
          { label: t("kpis.bookings"), value: formatNumber(data.kpis.bookings, locale) },
          { label: t("kpis.travelers"), value: formatNumber(data.kpis.travelers, locale) },
          { label: t("kpis.conversion"), value: `${data.kpis.conversionPercent}%` },
        ]}
      />
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title={t("byChannel")} bodyClassName="flex flex-col gap-2">
          {data.byChannel.map((row) => (
            <div key={row.channel} className="flex items-center justify-between rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm">
              <span className="capitalize">{row.channel}</span>
              <span className="flex gap-4 tabular">
                <span className="text-muted-foreground">{formatNumber(row.bookings, locale)}</span>
                <span>{formatPrice(row.revenueCents, { locale, currency: "USD" })}</span>
              </span>
            </div>
          ))}
        </Panel>
        <Panel title={t("byMonth")} bodyClassName="flex flex-col gap-2">
          {data.byMonth.map((row) => (
            <div key={row.month} className="flex items-center justify-between rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm">
              <span className="tabular">{row.month}</span>
              <span className="flex gap-4 tabular">
                <span className="text-muted-foreground">{formatNumber(row.bookings, locale)}</span>
                <span>{formatPrice(row.revenueCents, { locale, currency: "USD" })}</span>
              </span>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title={t("topTours")} bodyClassName="min-w-0">
        <DataTable label={t("topTours")} rows={data.topTours} columns={tourColumns} getRowKey={(r) => r.id} />
      </Panel>
    </>
  );
}

const SETTINGS_TABS = [
  "general",
  "branding",
  "localization",
  "booking-rules",
  "payments",
  "taxes",
  "notifications",
  "email-templates",
  "team",
  "roles",
  "integrations",
  "api",
  "audit-log",
  "billing",
  "profile",
  "security",
];

export function SettingsSectionView({ sectionKey }: { sectionKey: string }) {
  const t = useTranslations("admin.ops.settings");
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminSettingsSection | null>(async () => {
    if (!hydrated) return null;
    return api.admin.settings.section(sectionKey);
  }, [hydrated, sectionKey]);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("notFound")} lede={sectionKey} />;
  const section = query.data;

  function startEdit() {
    const next: Record<string, string> = {};
    for (const field of section.fields) next[field.label] = field.value;
    setDraft(next);
    setSaved(false);
    setError(null);
    setEditing(true);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const fields = section.fields.map((field) => ({
        label: field.label,
        value: draft[field.label] ?? field.value,
      }));
      await api.admin.settings.update(sectionKey, fields);
      setEditing(false);
      setSaved(true);
      query.reload();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  const headerAction = editing ? (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          setEditing(false);
          setError(null);
        }}
        disabled={busy}
        className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted disabled:opacity-45"
      >
        {t("cancel")}
      </button>
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
      >
        {busy ? t("saving") : t("save")}
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={startEdit}
      className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
    >
      {t("edit")}
    </button>
  );

  return (
    <>
      <PageHeader title={section.title} lede={section.description} action={headerAction} />
      <nav aria-label={t("nav")} className="mb-4 flex flex-wrap gap-1.5">
        {SETTINGS_TABS.map((tab) => (
          <Link
            key={tab}
            href={`/admin/settings/${tab}`}
            className={`rounded-full border px-3 py-1 font-sans text-xs capitalize ${
              tab === sectionKey ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
            }`}
          >
            {tab.replace("-", " ")}
          </Link>
        ))}
      </nav>
      <Panel bodyClassName="divide-y divide-border">
        {section.fields.map((field) => (
          <div key={field.label} className="flex flex-wrap items-center justify-between gap-2 py-3 font-sans text-sm">
            <span className="text-muted-foreground">{field.label}</span>
            {editing ? (
              <input
                aria-label={field.label}
                value={draft[field.label] ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, [field.label]: event.target.value }))
                }
                className="min-h-9 w-full max-w-sm rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm font-medium focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            ) : (
              <span className="font-medium">{field.value}</span>
            )}
          </div>
        ))}
      </Panel>
      {error ? <p className="mt-3 font-sans text-xs text-destructive">{error}</p> : null}
      {saved && !editing ? (
        <p role="status" className="mt-3 font-sans text-xs font-medium text-success">
          {t("saved")}
        </p>
      ) : null}
      <p className="mt-3 font-sans text-[11px] text-muted-foreground">{t("note")}</p>
    </>
  );
}
