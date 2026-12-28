"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "start" | "end";
  className?: string;
}

type SortState = { key: string; dir: "asc" | "desc" } | null;

/**
 * The console's shared table (brief §12): sortable headers, a sticky header row
 * and a card list on small screens, so no route needs its own scroll trick.
 */
export interface DataTableSelection {
  selectedKeys: string[];
  pageKeys: string[];
  onToggleRow: (key: string) => void;
  onTogglePage: () => void;
  labels: { selectAll: string; selectRow: string };
}

export function DataTable<T>({
  label,
  rows,
  columns,
  getRowKey,
  onRowClick,
  renderCard,
  footer,
  selection,
}: {
  label: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  renderCard?: (row: T) => React.ReactNode;
  footer?: React.ReactNode;
  selection?: DataTableSelection;
}) {
  const [sort, setSort] = React.useState<SortState>(null);
  const allOnPageSelected =
    Boolean(selection) &&
    selection!.pageKeys.length > 0 &&
    selection!.pageKeys.every((key) => selection!.selectedKeys.includes(key));

  const sorted = React.useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column?.sortValue) return rows;
    const direction = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = column.sortValue!(a);
      const right = column.sortValue!(b);
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * direction;
      }
      return String(left).localeCompare(String(right)) * direction;
    });
  }, [rows, sort, columns]);

  function toggleSort(key: string) {
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: "asc" };
      if (current.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  if (rows.length === 0) return <>{footer}</>;

  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full border-collapse font-sans text-sm">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr className="border-b border-border text-start">
              {selection ? (
                <th scope="col" className="w-10 px-3 py-2.5 text-start">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={() => selection.onTogglePage()}
                    aria-label={selection.labels.selectAll}
                    className="size-3.5 accent-[var(--primary)]"
                  />
                </th>
              ) : null}
              {columns.map((column) => {
                const active = sort?.key === column.key;
                const sortable = Boolean(column.sortValue);
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={
                      active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined
                    }
                    className={cn(
                      "whitespace-nowrap px-3 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
                      column.align === "end" ? "text-end" : "text-start",
                      column.className,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
                          active && "text-foreground",
                        )}
                      >
                        {column.header}
                        {active ? (
                          sort!.dir === "asc" ? (
                            <ArrowUp className="size-3" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-50" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === "Enter" && event.target === event.currentTarget) {
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                className={cn(
                  "border-b border-border/60 last:border-0",
                  onRowClick &&
                    "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
                )}
              >
                {selection ? (
                  <td className="px-3 py-3 align-middle">
                    <input
                      type="checkbox"
                      checked={selection.selectedKeys.includes(getRowKey(row))}
                      onChange={() => selection.onToggleRow(getRowKey(row))}
                      onClick={(event) => event.stopPropagation()}
                      aria-label={`${selection.labels.selectRow} ${getRowKey(row)}`}
                      className="size-3.5 accent-[var(--primary)]"
                    />
                  </td>
                ) : null}
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-3 py-3 align-middle",
                      column.align === "end" ? "text-end" : "text-start",
                      column.className,
                    )}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {renderCard ? (
        <ul className="flex flex-col gap-2.5 md:hidden">
          {sorted.map((row) => (
            <li key={getRowKey(row)}>{renderCard(row)}</li>
          ))}
        </ul>
      ) : null}

      {footer}
    </>
  );
}
