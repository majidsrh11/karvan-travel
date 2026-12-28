"use client";

import * as React from "react";
import { RefreshCw, Search } from "lucide-react";
import type { DataTableColumn } from "./data-table";
import { DataTable } from "./data-table";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel } from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function useHydrated(): boolean {
  return React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
}

export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function KpiStrip({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
          <p className="mt-1 font-display text-2xl tabular">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export function AdminListPage<T>({
  title,
  lede,
  actions,
  kpis,
  searchLabel,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  rows,
  columns,
  getRowKey,
  tableLabel,
  summary,
  emptyTitle,
  emptyLede,
  loading,
  error,
  reload,
}: {
  title: string;
  lede?: string;
  actions?: React.ReactNode;
  kpis?: { label: string; value: string }[];
  searchLabel: string;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  tableLabel: string;
  summary: string;
  emptyTitle: string;
  emptyLede: string;
  loading: boolean;
  error: boolean;
  reload: () => void;
}) {
  if (error) return <ErrorPanel onRetry={reload} />;
  if (loading) return <LoadingPanel />;

  return (
    <>
      <PageHeader
        title={title}
        lede={lede}
        action={
          <>
            {actions}
            <button
              type="button"
              onClick={reload}
              aria-label="Refresh"
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          </>
        }
      />
      {kpis ? <KpiStrip items={kpis} /> : null}
      <Panel bodyClassName="flex flex-col gap-3">
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">{searchLabel}</span>
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>
        {rows.length === 0 ? (
          <EmptyState icon={<Search className="size-5" aria-hidden="true" />} title={emptyTitle} lede={emptyLede} />
        ) : (
          <DataTable label={tableLabel} rows={rows} columns={columns} getRowKey={getRowKey} />
        )}
        <p className="font-sans text-[11px] text-muted-foreground tabular">{summary}</p>
      </Panel>
    </>
  );
}
