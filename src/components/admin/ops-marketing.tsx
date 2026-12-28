"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type {
  AdminBannerList,
  AdminBannerRow,
  AdminGiftCardList,
  AdminGiftCardRow,
  AdminPromotionList,
  AdminPromotionRow,
  AdminReferralList,
  AdminReferralRow,
} from "@/lib/schemas/admin";
import { PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, useDebounced, useHydrated } from "./opsutil";
import type { DataTableColumn } from "./data-table";

export function PromotionsListView() {
  const t = useTranslations("admin.ops.promotions");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminPromotionList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.promotions.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.code, r.description, r.kind].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminPromotionRow>[] = [
    { key: "code", header: t("columns.code"), sortValue: (r) => r.code, render: (r) => <span className="font-mono font-medium">{r.code}</span> },
    { key: "desc", header: t("columns.description"), render: (r) => <span className="truncate text-xs">{r.description}</span> },
    {
      key: "value",
      header: t("columns.value"),
      align: "end",
      sortValue: (r) => r.value,
      render: (r) => (r.kind === "percent" ? `${r.value}%` : formatPrice(r.value, { locale, currency: "USD" })),
    },
    { key: "redemptions", header: t("columns.redemptions"), align: "end", render: (r) => `${formatNumber(r.redemptions, locale)}/${r.maxRedemptions ?? "∞"}` },
    { key: "featured", header: t("columns.featured"), render: (r) => <span className="text-xs">{r.featured ? t("yes") : t("no")}</span> },
    { key: "ends", header: t("columns.ends"), sortValue: (r) => r.endsAt, render: (r) => <span className="text-xs">{r.endsAt.slice(0, 10)}</span> },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={t("lede")}
      actions={
        <Link href="/admin/promotions/new" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110">
          <Plus className="size-3.5" aria-hidden="true" /> {t("actions.new")}
        </Link>
      }
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      kpis={
        data
          ? [
              { label: t("kpis.total"), value: formatNumber(data.kpis.total, locale) },
              { label: t("kpis.active"), value: formatNumber(data.kpis.active, locale) },
              { label: t("kpis.featured"), value: formatNumber(data.kpis.featured, locale) },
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

export function PromotionNewView() {
  const t = useTranslations("admin.ops.promotions");
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [kind, setKind] = React.useState<"percent" | "fixed" | "free-extra">("percent");
  const [value, setValue] = React.useState("");
  const [minSpend, setMinSpend] = React.useState("0");
  const [maxRedemptions, setMaxRedemptions] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.admin.promotions.create({
        code,
        kind,
        value: kind === "fixed" ? Math.round(Number(value) * 100) : Math.round(Number(value)),
        minSpendCents: Math.round(Number(minSpend) * 100),
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
        description,
      });
      router.push("/admin/promotions");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t("new.title")}
        lede={t("new.lede")}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/promotions")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("detail.back")}
          </button>
        }
      />
      <Panel bodyClassName="flex flex-col gap-3">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.code")}</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.kind")}</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as "percent" | "fixed" | "free-extra")} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm">
              <option value="percent">{t("new.kindPercent")}</option>
              <option value="fixed">{t("new.kindFixed")}</option>
              <option value="free-extra">{t("new.kindExtra")}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.value")}</span>
            <input type="number" min={0} step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.minSpend")}</span>
            <input type="number" min={0} step="0.01" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.maxRedemptions")}</span>
            <input type="number" min={0} value={maxRedemptions} onChange={(e) => setMaxRedemptions(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("new.description")}</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm" required />
          </label>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <button type="submit" disabled={busy} className="inline-flex min-h-9 w-fit items-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45">
            {busy ? t("new.creating") : t("new.create")}
          </button>
        </form>
      </Panel>
    </>
  );
}

export function GiftCardsListView() {
  const t = useTranslations("admin.ops.giftCards");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminGiftCardList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.giftCards.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.code, r.recipientName, r.status].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminGiftCardRow>[] = [
    { key: "code", header: t("columns.code"), sortValue: (r) => r.code, render: (r) => <span className="font-mono font-medium">{r.code}</span> },
    { key: "recipient", header: t("columns.recipient"), sortValue: (r) => r.recipientName, render: (r) => r.recipientName },
    { key: "initial", header: t("columns.initial"), align: "end", sortValue: (r) => r.initialCents, render: (r) => formatPrice(r.initialCents, { locale, currency: "USD" }) },
    { key: "balance", header: t("columns.balance"), align: "end", sortValue: (r) => r.balanceCents, render: (r) => formatPrice(r.balanceCents, { locale, currency: "USD" }) },
    { key: "status", header: t("columns.status"), sortValue: (r) => r.status, render: (r) => <span className="text-xs capitalize">{r.status}</span> },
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
              { label: t("kpis.outstanding"), value: formatPrice(data.kpis.outstandingCents, { locale, currency: "USD" }) },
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

export function ReferralsListView() {
  const t = useTranslations("admin.ops.referrals");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminReferralList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.referrals.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.referrerName, r.code].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminReferralRow>[] = [
    { key: "name", header: t("columns.referrer"), sortValue: (r) => r.referrerName, render: (r) => <span className="font-medium">{r.referrerName}</span> },
    { key: "code", header: t("columns.code"), render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "invited", header: t("columns.invited"), align: "end", sortValue: (r) => r.friendsInvited, render: (r) => formatNumber(r.friendsInvited, locale) },
    { key: "booked", header: t("columns.booked"), align: "end", sortValue: (r) => r.friendsBooked, render: (r) => formatNumber(r.friendsBooked, locale) },
    { key: "points", header: t("columns.points"), align: "end", sortValue: (r) => r.rewardPoints, render: (r) => formatNumber(r.rewardPoints, locale) },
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
              { label: t("kpis.booked"), value: formatNumber(data.kpis.booked, locale) },
              { label: t("kpis.points"), value: formatNumber(data.kpis.points, locale) },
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

export function BannersListView() {
  const t = useTranslations("admin.ops.banners");
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminBannerList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.banners.list();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.title, r.placement].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminBannerRow>[] = [
    { key: "title", header: t("columns.title"), sortValue: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
    { key: "placement", header: t("columns.placement"), sortValue: (r) => r.placement, render: (r) => <span className="text-xs capitalize">{r.placement}</span> },
    { key: "status", header: t("columns.status"), render: (r) => <span className="text-xs">{r.active ? t("active") : t("inactive")}</span> },
    { key: "ends", header: t("columns.ends"), sortValue: (r) => r.endsAt, render: (r) => <span className="text-xs">{r.endsAt.slice(0, 10)}</span> },
  ];
  return (
    <AdminListPage
      title={t("title")}
      lede={t("lede")}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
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
