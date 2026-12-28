"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Plus, Search, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import type { AdminExtraList, AdminExtraRow } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";
import { ExtraDialog } from "./catalog-dialogs";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function ExtrasListView() {
  const t = useTranslations("admin.extras");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [dialog, setDialog] = React.useState<{ row: AdminExtraRow | null } | null>(null);

  const query = useAdminQuery<AdminExtraList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.extras.list();
  }, [hydrated]);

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
        <span className="truncate font-medium">{row.name[locale === "fa" ? "fa" : "en"]}</span>
      ),
    },
    {
      key: "category",
      header: t("columns.category"),
      sortValue: (row) => row.category,
      render: (row) => <span className="text-xs capitalize">{row.category}</span>,
    },
    {
      key: "price",
      header: t("columns.price"),
      align: "end",
      sortValue: (row) => row.priceCents,
      render: (row) => (
        <span className="font-sans text-xs tabular">{formatPrice(row.priceCents, { locale, currency: "USD" })}</span>
      ),
    },
    {
      key: "description",
      header: t("columns.description"),
      render: (row) => (
        <span className="block max-w-64 truncate text-xs text-muted-foreground">
          {row.description[locale === "fa" ? "fa" : "en"]}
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
          onClick={() => setDialog({ row })}
          aria-label={`${t("actions.edit")} ${row.name.en}`}
          className="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </button>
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
              onClick={() => setDialog({ row: null })}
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
      <Panel bodyClassName="flex flex-col gap-3">
        {data.rows.length === 0 ? (
          <EmptyState icon={<Search className="size-5" aria-hidden="true" />} title={t("table.emptyTitle")} lede={t("table.emptyLede")} />
        ) : (
          <DataTable label={t("table.title")} rows={data.rows} columns={columns} getRowKey={(row) => row.id} />
        )}
        <p className="font-sans text-[11px] text-muted-foreground tabular">
          {t("table.summary", { count: data.filteredTotal })}
        </p>
      </Panel>

      {dialog ? (
        <ExtraDialog
          initial={dialog.row}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            query.reload();
          }}
        />
      ) : null}
    </>
  );
}
