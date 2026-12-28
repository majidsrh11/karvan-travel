"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import type {
  AdminContentList,
  AdminFaqRow,
  AdminJournalDetail,
  AdminJournalList,
  AdminJournalRow,
  AdminMediaRow,
  AdminPageRow,
} from "@/lib/schemas/admin";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "./ui";
import { AdminListPage, useDebounced, useHydrated } from "./opsutil";
import type { DataTableColumn } from "./data-table";

export function JournalListView() {
  const t = useTranslations("admin.ops.journal");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<AdminJournalList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.content.journal();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data
    ? data.rows.filter((r) =>
        !needle ? true : [r.title, r.category, r.slug].join(" ").toLowerCase().includes(needle),
      )
    : [];
  const columns: DataTableColumn<AdminJournalRow>[] = [
    {
      key: "title",
      header: t("columns.title"),
      sortValue: (r) => r.title,
      render: (r) => (
        <Link href={`/admin/content/journal/${r.id}`} className="font-medium hover:text-primary">{r.title}</Link>
      ),
    },
    { key: "category", header: t("columns.category"), sortValue: (r) => r.category, render: (r) => <span className="text-xs">{r.category}</span> },
    { key: "author", header: t("columns.author"), sortValue: (r) => r.authorName, render: (r) => <span className="truncate text-xs">{r.authorName}</span> },
    { key: "read", header: t("columns.read"), align: "end", sortValue: (r) => r.readMinutes, render: (r) => `${formatNumber(r.readMinutes, locale)}m` },
    { key: "featured", header: t("columns.featured"), render: (r) => <span className="text-xs">{r.featured ? t("yes") : t("no")}</span> },
    { key: "published", header: t("columns.published"), sortValue: (r) => r.publishedAt, render: (r) => <span className="text-xs">{r.publishedAt.slice(0, 10)}</span> },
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
              { label: t("kpis.featured"), value: formatNumber(data.kpis.featured, locale) },
              { label: t("kpis.categories"), value: formatNumber(data.kpis.categories, locale) },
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

export function JournalEditorView({ id }: { id: string }) {
  const t = useTranslations("admin.ops.journal");
  const router = useRouter();
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminJournalDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.content.journalPost(id);
  }, [hydrated, id]);
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (!hydrated || query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("editor.notFound")} lede={id} />;
  const post = query.data.post;
  return (
    <>
      <PageHeader
        title={post.title}
        lede={`${post.category} · ${post.slug}`}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/content/journal")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("editor.back")}
          </button>
        }
      />
      <Panel bodyClassName="flex flex-col gap-3">
        <p className="font-sans text-sm text-muted-foreground">{post.excerpt}</p>
        <div className="grid gap-2 font-sans text-xs sm:grid-cols-3">
          <p><span className="text-muted-foreground">{t("columns.read")}: </span>{post.readMinutes}m</p>
          <p><span className="text-muted-foreground">{t("columns.featured")}: </span>{post.featured ? t("yes") : t("no")}</p>
          <p><span className="text-muted-foreground">{t("columns.published")}: </span>{post.publishedAt.slice(0, 10)}</p>
        </div>
        <p className="rounded-[var(--radius-control)] border border-dashed border-border p-3 font-sans text-xs text-muted-foreground">
          {t("editor.note")}
        </p>
      </Panel>
    </>
  );
}

function SimpleContentList<T>({
  title,
  lede,
  load,
  searchKeys,
  columns,
  getRowKey,
  summaryKey,
  emptyTitle,
  emptyLede,
  searchPlaceholder,
  tableLabel,
}: {
  title: string;
  lede: string;
  load: () => Promise<{ rows: T[]; filteredTotal: number } | null>;
  searchKeys: (row: T) => string;
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  summaryKey: string;
  emptyTitle: string;
  emptyLede: string;
  searchPlaceholder: string;
  tableLabel: string;
}) {
  const t = useTranslations("admin.ops.content");
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<{ rows: T[]; filteredTotal: number } | null>(async () => {
    if (!hydrated) return null;
    return load();
  }, [hydrated]);
  const data = query.data;
  const needle = debounced.trim().toLowerCase();
  const rows = data ? data.rows.filter((r) => (!needle ? true : searchKeys(r).toLowerCase().includes(needle))) : [];
  return (
    <AdminListPage
      title={title}
      lede={lede}
      loading={!hydrated || query.loading}
      error={query.error}
      reload={query.reload}
      searchLabel={t("search")}
      searchPlaceholder={searchPlaceholder}
      searchValue={search}
      onSearchChange={setSearch}
      rows={rows}
      columns={columns}
      getRowKey={getRowKey}
      tableLabel={tableLabel}
      summary={t(summaryKey, { count: rows.length })}
      emptyTitle={emptyTitle}
      emptyLede={emptyLede}
    />
  );
}

export function PagesListView() {
  const t = useTranslations("admin.ops.pages");
  const hydrated = useHydrated();
  const query = useAdminQuery<AdminContentList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.content.pages();
  }, [hydrated]);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const rows = query.data
    ? query.data.rows.filter((r) => {
        const needle = debounced.trim().toLowerCase();
        return !needle ? true : [r.title, r.slug].join(" ").toLowerCase().includes(needle);
      })
    : [];
  const columns: DataTableColumn<AdminPageRow>[] = [
    { key: "title", header: t("columns.title"), sortValue: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
    { key: "slug", header: t("columns.slug"), sortValue: (r) => r.slug, render: (r) => <span className="font-mono text-xs">/{r.slug}</span> },
    { key: "updated", header: t("columns.updated"), sortValue: (r) => r.updatedAt, render: (r) => <span className="text-xs">{r.updatedAt.slice(0, 10)}</span> },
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

export function FaqsListView() {
  return (
    <SimpleContentList<AdminFaqRow>
      title="FAQs"
      lede="Frequently asked questions shown on the public site."
      load={() => api.admin.content.faqs()}
      searchKeys={(r) => `${r.question} ${r.category}`}
      columns={[
        { key: "question", header: "Question", sortValue: (r) => r.question, render: (r) => <span className="font-medium">{r.question}</span> },
        { key: "category", header: "Category", sortValue: (r) => r.category, render: (r) => <span className="text-xs">{r.category}</span> },
        { key: "answer", header: "Answer", render: (r) => <span className="truncate text-xs text-muted-foreground">{r.answer}</span> },
      ]}
      getRowKey={(r) => r.id}
      summaryKey="summary"
      emptyTitle="No FAQs"
      emptyLede="No FAQs found."
      searchPlaceholder="Question or category..."
      tableLabel="FAQs"
    />
  );
}

export function MediaListView() {
  const t = useTranslations("admin.ops.media");
  const hydrated = useHydrated();
  const [search, setSearch] = React.useState("");
  const debounced = useDebounced(search);
  const query = useAdminQuery<{ rows: AdminMediaRow[]; filteredTotal: number } | null>(async () => {
    if (!hydrated) return null;
    return api.admin.content.media();
  }, [hydrated]);
  const rows = query.data
    ? query.data.rows.filter((r) => {
        const needle = debounced.trim().toLowerCase();
        return !needle ? true : [r.key, r.usedBy].join(" ").toLowerCase().includes(needle);
      })
    : [];
  const columns: DataTableColumn<AdminMediaRow>[] = [
    { key: "key", header: t("columns.key"), sortValue: (r) => r.key, render: (r) => <span className="font-mono text-xs">{r.key}</span> },
    { key: "usedBy", header: t("columns.usedBy"), sortValue: (r) => r.usedBy, render: (r) => <span className="truncate text-xs">{r.usedBy}</span> },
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
