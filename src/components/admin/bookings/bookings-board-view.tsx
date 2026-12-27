"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { BOOKING_STATUS_ORDER } from "@/lib/mock/booking-status";
import type { BookingStatus } from "@/lib/schemas";
import type { AdminBookingList, AdminBookingRow } from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import { ErrorPanel, LoadingPanel, PageHeader, useAdminQuery } from "../ui";
import { BookingsNav, money } from "./shared";

/** A column can hold 130 cards; the first few are enough to read the board. */
const COLUMN_PREVIEW = 10;

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Kanban over the same booking rows as the list. Columns are the booking
 * statuses; a card can be dragged to another column, or moved with the select
 * inside it (drag is not available to keyboard or touch users).
 */
export function BookingsBoardView() {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<AdminBookingList | null>(async () => {
    if (!hydrated) return null;
    return api.admin.bookings.list({});
  }, [hydrated]);

  const [dragging, setDragging] = React.useState<string | null>(null);
  const [dropTarget, setDropTarget] = React.useState<BookingStatus | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const rows = query.data.rows;
  const byStatus = new Map<string, AdminBookingRow[]>();
  for (const status of BOOKING_STATUS_ORDER) byStatus.set(status, []);
  for (const row of rows) {
    const list = byStatus.get(row.status);
    if (list) list.push(row);
  }

  async function move(ref: string, status: BookingStatus) {
    const row = rows.find((item) => item.ref === ref);
    if (!row || row.status === status || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await api.admin.bookings.update(ref, { status });
      query.reload();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
      setDragging(null);
      setDropTarget(null);
    }
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("board.lede")}
        action={
          <>
            <BookingsNav />
            <button
              type="button"
              onClick={query.reload}
              aria-label={t("actions.refresh")}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          </>
        }
      />

      {failed ? (
        <p role="status" className="mb-3 rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
          {t("board.failed")}
        </p>
      ) : null}

      <div className="relative overflow-x-auto pb-2">
        <div className="grid min-w-[1080px] grid-cols-6 gap-3">
          {BOOKING_STATUS_ORDER.map((status) => {
            const column = byStatus.get(status) ?? [];
            const total = column.reduce((sum, row) => sum + row.totalCents, 0);
            const visible = column.slice(0, COLUMN_PREVIEW);
            return (
              <section
                key={status}
                aria-label={t(`status.${status}`)}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropTarget(status);
                }}
                onDragLeave={() => setDropTarget((current) => (current === status ? null : current))}
                onDrop={(event) => {
                  event.preventDefault();
                  const ref = event.dataTransfer.getData("text/plain");
                  if (ref) void move(ref, status);
                }}
                className={cn(
                  "flex min-h-64 flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-muted/25 p-2",
                  dropTarget === status && "border-primary bg-primary-soft/30",
                )}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t(`status.${status}`)}
                  </h2>
                  <span className="rounded-full bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold tabular">
                    {column.length}
                  </span>
                </div>
                <p className="px-1 font-sans text-[10px] text-muted-foreground tabular">
                  {money(total, locale)}
                </p>

                <ul className="flex flex-col gap-2">
                  {visible.map((row) => (
                    <li
                      key={row.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", row.ref);
                        event.dataTransfer.effectAllowed = "move";
                        setDragging(row.ref);
                      }}
                      onDragEnd={() => setDragging(null)}
                      className={cn(
                        "rounded-[var(--radius-control)] border border-border bg-card p-2.5 shadow-sm",
                        dragging === row.ref && "opacity-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/admin/bookings/${row.ref}`}
                          className="font-mono text-[11px] font-semibold text-primary hover:underline"
                        >
                          {row.ref}
                        </Link>
                        <span className="font-sans text-[10px] text-muted-foreground">
                          {row.pax} pax
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 font-sans text-xs font-medium">
                        {row.tourTitle[locale === "fa" ? "fa" : "en"]}
                      </p>
                      <p className="truncate font-sans text-[11px] text-muted-foreground">
                        {row.customerName}
                      </p>
                      <p className="mt-1 font-sans text-[10px] text-muted-foreground">
                        {row.departureStart
                          ? formatDate(row.departureStart, locale, { style: "short" })
                          : t("columns.noDeparture")}
                        {" · "}
                        <span className="tabular">{money(row.totalCents, locale)}</span>
                      </p>
                      <label className="mt-2 flex items-center gap-1">
                        <span className="sr-only">
                          {t("board.moveTo")} — {row.ref}
                        </span>
                        <select
                          value={row.status}
                          onChange={(event) => void move(row.ref, event.target.value as BookingStatus)}
                          disabled={saving}
                          className="min-h-7 w-full rounded-[4px] border border-border bg-background px-1 font-sans text-[10px]"
                        >
                          {BOOKING_STATUS_ORDER.map((option) => (
                            <option key={option} value={option}>
                              {t(`status.${option}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
                {column.length > COLUMN_PREVIEW ? (
                  <p className="px-1 pb-1 font-sans text-[10px] text-muted-foreground">
                    {t("board.more", { count: column.length - COLUMN_PREVIEW })}
                  </p>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
      <p className="mt-2 font-sans text-[11px] text-muted-foreground">{t("board.hint")}</p>
    </>
  );
}
