"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Plus, Search, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import type { AdminStayList, AdminStayRow } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";
import { StayDialog } from "./catalog-dialogs";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function StaysListView() {
  const t = useTranslations("admin.stays");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [dialog, setDialog] = React.useState<{ row: AdminStayRow | null } | null>(null);

  const query = useAdminQuery<{
    stays: AdminStayList;
    destinations: { id: string; name: { en: string; fa: string } }[];
  } | null>(async () => {
    if (!hydrated) return null;
    const [stays, destinations] = await Promise.all([
      api.admin.stays.list(),
      api.admin.destinations.list(),
    ]);
    return {
      stays,
      destinations: destinations.rows.map((row) => ({ id: row.id, name: row.name })),
    };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data.stays;
  const destinationOptions = query.data.destinations.map((destination) => ({
    id: destination.id,
    name: destination.name[locale === "fa" ? "fa" : "en"],
  }));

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
      key: "stars",
      header: t("columns.stars"),
      align: "end",
      sortValue: (row) => row.stars,
      render: (row) => <span className="font-sans text-xs tabular">{row.stars}★</span>,
    },
    {
      key: "rating",
      header: t("columns.rating"),
      align: "end",
      sortValue: (row) => row.rating,
      render: (row) => <span className="font-sans text-xs tabular">{row.rating.toFixed(1)}</span>,
    },
    {
      key: "amenities",
      header: t("columns.amenities"),
      align: "end",
      sortValue: (row) => row.amenitiesCount,
      render: (row) => <span className="font-sans text-xs tabular">{formatNumber(row.amenitiesCount, locale)}</span>,
    },
    {
      key: "roomType",
      header: t("columns.roomType"),
      render: (row) => (
        <span className="block max-w-40 truncate text-xs text-muted-foreground">
          {row.roomType[locale === "fa" ? "fa" : "en"]}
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
        <StayDialog
          initial={dialog.row}
          destinations={destinationOptions}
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
