"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft, Send, Star } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import type {
  AdminReviewList,
  AdminReviewRow,
  AdminSupportDetail,
  AdminSupportList,
  AdminSupportRow,
} from "@/lib/schemas/admin";
import { Dialog, DialogContent } from "@/components/ui/overlays";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, useDebounced, useHydrated } from "./opsutil";
import type { DataTableColumn } from "./data-table";

export function ReviewsListView() {
  const t = useTranslations("admin.ops.reviews");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [replyFor, setReplyFor] = React.useState<AdminReviewRow | null>(null);
  const [replyBody, setReplyBody] = React.useState("");
  const [replyBusy, setReplyBusy] = React.useState(false);

  const query = useAdminQuery<AdminReviewList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.reviews.list();
  }, [hydrated]);

  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle
          ? true
          : [r.title, r.body, r.customerName, r.tourTitle, r.status, r.sentiment]
              .join(" ")
              .toLowerCase()
              .includes(needle),
      )
    : [];

  async function moderate(id: string, status: AdminReviewRow["status"]) {
    setBusyId(id);
    try {
      await api.admin.reviews.moderate(id, status);
      query.reload();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(id: string, featured: boolean) {
    setBusyId(id);
    try {
      await api.admin.reviews.feature(id, featured);
      query.reload();
    } finally {
      setBusyId(null);
    }
  }

  function openReply(row: AdminReviewRow) {
    setReplyFor(row);
    setReplyBody(row.operatorReply ?? "");
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!replyFor || !replyBody.trim()) return;
    setReplyBusy(true);
    try {
      await api.admin.reviews.reply(replyFor.id, replyBody);
      setReplyFor(null);
      setReplyBody("");
      query.reload();
    } finally {
      setReplyBusy(false);
    }
  }

  const columns: DataTableColumn<AdminReviewRow>[] = [
    {
      key: "title",
      header: t("columns.review"),
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate font-medium">
            {r.title}
            {r.featured ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 font-sans text-[10px] font-semibold text-accent-ink">
                <Star className="size-2.5" aria-hidden="true" />
                {t("featuredBadge")}
              </span>
            ) : null}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {r.customerName} · {r.tourTitle}
          </p>
          {r.operatorReply ? (
            <p className="mt-1 truncate text-[11px] text-primary">
              {t("operatorReply")}: {r.operatorReply}
            </p>
          ) : null}
        </div>
      ),
    },
    { key: "rating", header: t("columns.rating"), align: "end", sortValue: (r) => r.rating, render: (r) => <span className="tabular">{r.rating.toFixed(1)}</span> },
    {
      key: "sentiment",
      header: t("columns.sentiment"),
      sortValue: (r) => r.sentiment,
      render: (r) => (
        <span
          className={
            r.sentiment === "positive"
              ? "inline-flex rounded-full bg-success/15 px-2 py-0.5 font-sans text-[11px] font-semibold text-success"
              : r.sentiment === "negative"
                ? "inline-flex rounded-full bg-destructive/15 px-2 py-0.5 font-sans text-[11px] font-semibold text-destructive"
                : "inline-flex rounded-full bg-muted px-2 py-0.5 font-sans text-[11px] font-semibold text-muted-foreground"
          }
        >
          {t(`sentiment.${r.sentiment}` as never)}
        </span>
      ),
    },
    { key: "status", header: t("columns.status"), sortValue: (r) => r.status, render: (r) => <span className="text-xs capitalize">{r.status}</span> },
    {
      key: "actions",
      header: t("columns.actions"),
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={busyId === r.id || r.status === "published"}
            onClick={() => moderate(r.id, "published")}
            className="rounded-full border border-border px-2.5 py-1 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-40"
          >
            {t("actions.approve")}
          </button>
          <button
            type="button"
            disabled={busyId === r.id || r.status === "hidden"}
            onClick={() => moderate(r.id, "hidden")}
            className="rounded-full border border-border px-2.5 py-1 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-40"
          >
            {t("actions.hide")}
          </button>
          <button
            type="button"
            disabled={busyId === r.id}
            aria-pressed={r.featured}
            onClick={() => toggleFeatured(r.id, !r.featured)}
            className="rounded-full border border-border px-2.5 py-1 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-40"
          >
            {r.featured ? t("actions.unfeature") : t("actions.feature")}
          </button>
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => openReply(r)}
            className="rounded-full border border-border px-2.5 py-1 font-sans text-[11px] font-semibold hover:bg-muted disabled:opacity-40"
          >
            {t("actions.reply")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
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
                { label: t("kpis.pending"), value: formatNumber(data.kpis.pending, locale) },
                { label: t("kpis.published"), value: formatNumber(data.kpis.published, locale) },
                { label: t("kpis.average"), value: data.kpis.average.toFixed(2) },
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
      <Dialog
        open={replyFor !== null}
        onOpenChange={(open) => {
          if (!open) setReplyFor(null);
        }}
      >
        <DialogContent
          title={t("reply.title")}
          description={replyFor ? `${replyFor.title} · ${replyFor.customerName}` : t("reply.lede")}
          closeLabel={t("reply.cancel")}
        >
          <form onSubmit={sendReply} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 font-sans text-xs">
              <span className="text-muted-foreground">{t("reply.template")}</span>
              <select
                value=""
                onChange={(event) => {
                  const key = event.target.value;
                  if (key && key !== "none") setReplyBody(t(`reply.templates.${key}` as never));
                }}
                className="rounded-[var(--radius-control)] border border-border bg-card px-3 py-2 font-sans text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {["none", "thanks", "apology", "followup"].map((key) => (
                  <option key={key} value={key}>
                    {t(`reply.templates.${key}` as never)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-sans text-xs">
              <span className="text-muted-foreground">{t("operatorReply")}</span>
              <textarea
                value={replyBody}
                onChange={(event) => setReplyBody(event.target.value)}
                rows={4}
                placeholder={t("reply.placeholder")}
                className="w-full rounded-[var(--radius-control)] border border-border bg-background p-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                required
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyFor(null)}
                className="inline-flex min-h-9 items-center rounded-full border border-border px-4 font-sans text-xs font-semibold hover:bg-muted"
              >
                {t("reply.cancel")}
              </button>
              <button
                type="submit"
                disabled={replyBusy || !replyBody.trim()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
              >
                <Send className="size-3.5" aria-hidden="true" />
                {replyBusy ? t("reply.sending") : t("reply.send")}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SupportListView() {
  const t = useTranslations("admin.ops.support");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);

  const query = useAdminQuery<AdminSupportList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.support.list();
  }, [hydrated]);

  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.ref, r.subject, r.customerName, r.status, r.priority].join(" ").toLowerCase().includes(needle),
      )
    : [];

  const columns: DataTableColumn<AdminSupportRow>[] = [
    {
      key: "ref",
      header: t("columns.ticket"),
      sortValue: (r) => r.ref,
      render: (r) => (
        <Link href={`/admin/support/${r.id}`} className="font-medium hover:text-primary">{r.ref}</Link>
      ),
    },
    { key: "subject", header: t("columns.subject"), sortValue: (r) => r.subject, render: (r) => <span className="truncate text-xs">{r.subject}</span> },
    { key: "customer", header: t("columns.customer"), sortValue: (r) => r.customerName, render: (r) => <span className="truncate text-xs">{r.customerName}</span> },
    { key: "priority", header: t("columns.priority"), sortValue: (r) => r.priority, render: (r) => <span className="text-xs capitalize">{r.priority}</span> },
    { key: "status", header: t("columns.status"), sortValue: (r) => r.status, render: (r) => <span className="text-xs capitalize">{r.status}</span> },
    { key: "assignee", header: t("columns.assignee"), sortValue: (r) => r.assigneeName ?? "", render: (r) => <span className="truncate text-xs">{r.assigneeName ?? "—"}</span> },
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
              { label: t("kpis.pending"), value: formatNumber(data.kpis.pending, locale) },
              { label: t("kpis.urgent"), value: formatNumber(data.kpis.urgent, locale) },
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

export function SupportDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.ops.support");
  const router = useRouter();
  const hydrated = useHydrated();
  const [body, setBody] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const query = useAdminQuery<AdminSupportDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.support.byId(id);
  }, [hydrated, id]);

  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;

  const thread = query.data.thread;

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.admin.support.reply(thread.id, body);
      setBody("");
      query.reload();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={`${thread.ref} · ${thread.subject}`}
        lede={`${thread.customerName} · ${thread.priority} · ${thread.status}`}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/support")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("detail.back")}
          </button>
        }
      />
      <Panel className="mb-4" title={t("detail.conversation")} bodyClassName="flex flex-col gap-3">
        {thread.messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[85%] rounded-[var(--radius-card)] border p-3 ${
              msg.author === "agent"
                ? "self-end border-primary/30 bg-primary/5"
                : "self-start border-border bg-muted/40"
            }`}
          >
            <p className="font-sans text-[11px] font-semibold uppercase text-muted-foreground">
              {msg.author === "agent" ? t("detail.agent") : thread.customerName} · {msg.createdAt.slice(0, 10)}
            </p>
            <p className="mt-1 font-sans text-sm">{msg.body}</p>
          </div>
        ))}
      </Panel>
      <Panel title={t("detail.reply")} bodyClassName="flex flex-col gap-2">
        <form onSubmit={send} className="flex flex-col gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder={t("detail.replyPlaceholder")}
            className="w-full rounded-[var(--radius-control)] border border-border bg-background p-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            required
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
          >
            <Send className="size-3.5" aria-hidden="true" /> {busy ? t("detail.sending") : t("detail.send")}
          </button>
        </form>
      </Panel>
    </>
  );
}
