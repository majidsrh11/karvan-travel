"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber } from "@/lib/format";
import type { AdminBookingCalendar, AdminBookingCalendarDeparture } from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";
import {
  addDaysISO,
  BookingsNav,
  money,
  monthCells,
  parseISO,
  shiftMonthISO,
  startOfWeekISO,
} from "./shared";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type CalendarMode = "month" | "week" | "timeline";

const MODES: { id: CalendarMode; key: string }[] = [
  { id: "month", key: "month" },
  { id: "week", key: "week" },
  { id: "timeline", key: "timeline" },
];

function dayNumber(iso: string): number {
  return parseISO(iso).getUTCDate();
}

export function BookingsCalendarView() {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [mode, setMode] = React.useState<CalendarMode>("month");
  const [anchor, setAnchor] = React.useState<string | null>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [moveNotice, setMoveNotice] = React.useState<string | null>(null);

  const query = useAdminQuery<AdminBookingCalendar | null>(async () => {
    if (!hydrated) return null;
    return api.admin.bookings.calendar();
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;
  // The seed never departs inside the current month (first departure is at
  // least ~17 days out), so the month view opens on the next real departure
  // instead of an empty grid — "Today" still jumps back (L-050).
  const nextDeparture = data.departures.find((departure) => departure.startDate >= data.today);
  const today = anchor ?? nextDeparture?.startDate ?? data.today;

  const byDate = new Map<string, AdminBookingCalendarDeparture[]>();
  for (const departure of data.departures) {
    const list = byDate.get(departure.startDate) ?? [];
    list.push(departure);
    byDate.set(departure.startDate, list);
  }

  const monthLabel = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    calendar: locale === "fa" ? "persian" : "gregory",
  } as Intl.DateTimeFormatOptions).format(parseISO(today));

  const weekStart = startOfWeekISO(today);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDaysISO(weekStart, index));
  const weekLabel = `${formatDate(weekStart, locale, { style: "short" })} – ${formatDate(
    addDaysISO(weekStart, 6),
    locale,
    { style: "short" },
  )}`;

  const timelineStart = startOfWeekISO(today);
  const timelineDays = 56;
  const timelineEnd = addDaysISO(timelineStart, timelineDays);
  const timelineRows = data.departures.filter(
    (departure) =>
      departure.startDate >= timelineStart && departure.startDate < timelineEnd,
  );
  const timelineWeeks = Array.from({ length: 8 }, (_, index) =>
    addDaysISO(timelineStart, index * 7),
  );

  const weekdayFormat = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    weekday: "short",
    timeZone: "UTC",
    calendar: locale === "fa" ? "persian" : "gregory",
  } as Intl.DateTimeFormatOptions);

  function step(direction: -1 | 1) {
    if (mode === "month") setAnchor(shiftMonthISO(today, direction));
    else if (mode === "week") setAnchor(addDaysISO(today, direction * 7));
    else setAnchor(addDaysISO(today, direction * 28));
  }

  async function moveDeparture(departureId: string, date: string) {
    const departure = data.departures.find((row) => row.id === departureId);
    if (!departure || departure.startDate === date) return;
    try {
      await api.admin.departures.update(departureId, { startDate: date });
      setMoveNotice(t("calendar.moved", { date: formatDate(date, locale, { style: "short" }) }));
      query.reload();
    } catch {
      setMoveNotice(t("calendar.moveFailed"));
    }
  }

  function dayDropProps(cell: string) {
    return {
      onDragOver: (event: React.DragEvent) => {
        if (dragId) event.preventDefault();
      },
      onDrop: (event: React.DragEvent) => {
        event.preventDefault();
        const id = dragId ?? event.dataTransfer.getData("text/plain");
        setDragId(null);
        if (id) void moveDeparture(id, cell);
      },
    };
  }

  function departureChip(departure: AdminBookingCalendarDeparture) {
    return (
      <span
        key={departure.id}
        draggable
        onDragStart={(event) => {
          setDragId(departure.id);
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", departure.id);
        }}
        onDragEnd={() => setDragId(null)}
        data-departure-id={departure.id}
        title={`${departure.tourTitle[locale === "fa" ? "fa" : "en"]} · ${t("calendar.seats", {
          sold: departure.sold,
          capacity: departure.capacity,
        })}`}
        className={cn(
          "block cursor-grab truncate rounded-[4px] px-1 py-0.5 text-[10px] font-medium active:cursor-grabbing",
          departure.status === "sold-out"
            ? "bg-destructive/10 text-destructive"
            : departure.status === "few-seats"
              ? "bg-warning/15 text-warning"
              : "bg-primary-soft text-primary",
        )}
      >
        {departure.tourTitle[locale === "fa" ? "fa" : "en"]}
      </span>
    );
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("calendar.lede")}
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

      <Panel
        bodyClassName="flex flex-col gap-4"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <div role="group" aria-label={t("calendar.mode")} className="inline-flex rounded-full bg-muted p-1">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  aria-pressed={mode === item.id}
                  className={cn(
                    "min-h-7 rounded-full px-2.5 font-sans text-[11px] font-semibold",
                    mode === item.id
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`calendar.${item.key}`)}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={t("calendar.prev")}
                className="inline-flex size-8 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAnchor(data.today)}
                className="min-h-8 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
              >
                {t("calendar.today")}
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={t("calendar.next")}
                className="inline-flex size-8 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>
        }
      >
        <p className="font-display text-xl leading-tight">
          {mode === "month" ? monthLabel : mode === "week" ? weekLabel : t("calendar.window")}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-sans text-[11px] text-muted-foreground">{t("calendar.moveHint")}</p>
          {dragId ? (
            <p role="status" className="font-sans text-[11px] font-semibold text-primary">
              {t("calendar.dragging")}
            </p>
          ) : null}
          {moveNotice ? (
            <p role="status" className="font-sans text-[11px] font-semibold text-primary">
              {moveNotice}
            </p>
          ) : null}
        </div>

        {mode === "month" ? (
          <div className="relative overflow-x-auto">
            <div className="min-w-[560px]">
              <div className="grid grid-cols-7 gap-1">
                {weekDays.map((day) => (
                  <span
                    key={day}
                    className="pb-1 text-center font-sans text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    {weekdayFormat.format(parseISO(day))}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells(today).map((cell) => {
                  const departures = byDate.get(cell) ?? [];
                  const inMonth = cell.slice(0, 7) === today.slice(0, 7);
                  return (
                    <div
                      key={cell}
                      data-day={cell}
                      {...dayDropProps(cell)}
                      className={cn(
                        "flex min-h-20 flex-col gap-0.5 rounded-[var(--radius-control)] border p-1",
                        inMonth ? "border-border bg-card" : "border-border/40 bg-muted/20",
                        cell === data.today && "border-primary",
                        dragId && "border-dashed border-primary/50",
                      )}
                    >
                      <span
                        className={cn(
                          "font-sans text-[11px] font-medium",
                          inMonth ? "text-foreground" : "text-muted-foreground/60",
                          cell === data.today && "text-primary",
                        )}
                      >
                        {formatNumber(dayNumber(cell), locale)}
                      </span>
                      {departures.slice(0, 2).map(departureChip)}
                      {departures.length > 2 ? (
                        <span className="px-1 font-sans text-[10px] text-muted-foreground">
                          {t("calendar.more", { count: departures.length - 2 })}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {mode === "week" ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
            {weekDays.map((day) => {
              const departures = byDate.get(day) ?? [];
              return (
                <div
                  key={day}
                  data-day={day}
                  {...dayDropProps(day)}
                  className={cn(
                    "flex min-w-0 flex-col gap-1.5 rounded-[var(--radius-card)] border border-border p-2",
                    day === data.today && "border-primary bg-primary-soft/20",
                    dragId && "border-dashed border-primary/50",
                  )}
                >
                  <p className="font-sans text-[11px] font-semibold">
                    {weekdayFormat.format(parseISO(day))} ·{" "}
                    {formatNumber(dayNumber(day), locale)}
                  </p>
                  {departures.length === 0 ? (
                    <p className="font-sans text-[10px] text-muted-foreground">{t("calendar.free")}</p>
                  ) : (
                    departures.map((departure) => (
                      <div
                        key={departure.id}
                        draggable
                        data-departure-id={departure.id}
                        onDragStart={(event) => {
                          setDragId(departure.id);
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", departure.id);
                        }}
                        onDragEnd={() => setDragId(null)}
                        className="cursor-grab rounded-[4px] border border-border/60 bg-card p-1.5 active:cursor-grabbing"
                      >
                        <p className="line-clamp-2 font-sans text-[11px] font-medium">
                          {departure.tourTitle[locale === "fa" ? "fa" : "en"]}
                        </p>
                        <p className="mt-0.5 font-sans text-[10px] text-muted-foreground">
                          {t("calendar.seats", {
                            sold: departure.sold,
                            capacity: departure.capacity,
                          })}
                        </p>
                        <p className="font-sans text-[10px] text-muted-foreground tabular">
                          {money(departure.revenueCents, locale)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {mode === "timeline" ? (
          timelineRows.length === 0 ? (
            <EmptyState title={t("calendar.empty")} lede={t("calendar.emptyLede")} />
          ) : (
            <div className="relative overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-8 gap-1">
                  {timelineWeeks.map((week) => (
                    <span
                      key={week}
                      className="pb-1 text-center font-sans text-[10px] font-medium text-muted-foreground"
                    >
                      {formatDate(week, locale, { style: "short" })}
                    </span>
                  ))}
                </div>
                <ul className="flex flex-col gap-1.5">
                  {timelineRows.map((departure) => {
                    const offset = Math.max(
                      0,
                      Math.round(
                        (parseISO(departure.startDate).getTime() -
                          parseISO(timelineStart).getTime()) /
                          86_400_000,
                      ),
                    );
                    const startPercent = Math.min(98, (offset / timelineDays) * 100);
                    const width = Math.max(
                      1.6,
                      Math.min(100 - startPercent, (departure.durationDays / timelineDays) * 100),
                    );
                    return (
                      <li key={departure.id} className="grid grid-cols-[10rem_1fr] items-center gap-2">
                        <span className="truncate font-sans text-[11px] font-medium">
                          {departure.tourTitle[locale === "fa" ? "fa" : "en"]}
                        </span>
                        <span
                          className="relative block h-7 overflow-hidden rounded-[4px] border border-border/40 bg-muted/30"
                          title={`${departure.tourTitle[locale === "fa" ? "fa" : "en"]} · ${formatDate(
                            departure.startDate,
                            locale,
                          )} · ${t("calendar.seats", {
                            sold: departure.sold,
                            capacity: departure.capacity,
                          })}`}
                        >
                          <span
                            className="absolute inset-y-0.5 rounded-[3px] bg-primary/80 px-1.5 text-[10px] leading-6 text-primary-foreground"
                            style={{
                              insetInlineStart: `${startPercent}%`,
                              width: `${width}%`,
                            }}
                          >
                            <span className="truncate">
                              {formatNumber(departure.sold, locale)}/{formatNumber(departure.capacity, locale)}
                            </span>
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )
        ) : null}

        {mode === "timeline" && timelineRows.length > 0
          ? data.unscheduled.length > 0
            ? (
                <p className="border-t border-border pt-3 font-sans text-[11px] text-muted-foreground">
                  {t("calendar.unscheduled", { count: data.unscheduled.length })}
                </p>
              )
            : null
          : null}
      </Panel>
    </>
  );
}
