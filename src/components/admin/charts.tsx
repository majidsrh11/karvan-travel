"use client";

import * as React from "react";
import type { AdminSeriesPoint } from "@/lib/schemas/admin";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

/* -------------------------------------------------------------- sparkline */

export function Sparkline({
  points,
  className,
}: {
  points: number[];
  className?: string;
}) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 104;
  const height = 32;
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((point - min) / span) * (height - 4) - 2;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-8 w-24", className)}
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------ combo chart */

export function ComboChart({
  points,
  locale,
  showPrevious,
  labels,
  label,
}: {
  points: AdminSeriesPoint[];
  locale: string;
  showPrevious: boolean;
  labels: { revenue: string; bookings: string; previous: string };
  label: string;
}) {
  const gradientId = React.useId().replace(/:/g, "");
  const width = 820;
  const height = 260;
  const padX = 10;
  const padTop = 16;
  const padBottom = 28;
  const innerWidth = width - padX * 2;
  const innerHeight = height - padTop - padBottom;

  if (points.length === 0) {
    return (
      <p className="py-10 text-center font-sans text-sm text-muted-foreground">
        {labels.revenue}: 0
      </p>
    );
  }

  const maxRevenue = Math.max(
    1,
    ...points.map((point) => Math.max(point.revenueCents, showPrevious ? point.previousRevenueCents : 0)),
  );
  const maxBookings = Math.max(1, ...points.map((point) => Math.max(point.bookings, showPrevious ? point.previousBookings : 0)));
  const step = innerWidth / Math.max(1, points.length - 1);
  const barWidth = Math.max(2, Math.min(16, innerWidth / points.length / 2.6));

  const revenuePath = points
    .map((point, index) => {
      const x = padX + index * step;
      const y = padTop + innerHeight - (point.revenueCents / maxRevenue) * innerHeight;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const areaPath = `${revenuePath} L${(padX + (points.length - 1) * step).toFixed(1)},${padTop + innerHeight} L${padX},${padTop + innerHeight} Z`;

  const previousPath = points
    .map((point, index) => {
      const x = padX + index * step;
      const y = padTop + innerHeight - (point.previousRevenueCents / maxRevenue) * innerHeight;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const tickIndexes = [0, Math.floor(points.length / 2), points.length - 1].filter(
    (value, index, list) => list.indexOf(value) === index,
  );

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-4 font-sans text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" aria-hidden="true" />
          {labels.revenue}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-[var(--accent)]" aria-hidden="true" />
          {labels.bookings}
        </span>
        {showPrevious ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-muted-foreground" aria-hidden="true" />
            {labels.previous}
          </span>
        ) : null}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padX}
            x2={width - padX}
            y1={padTop + innerHeight * (1 - fraction)}
            y2={padTop + innerHeight * (1 - fraction)}
            stroke="var(--border)"
            strokeWidth="1"
          />
        ))}
        {points.map((point, index) => {
          const x = padX + index * step - barWidth / 2;
          const barHeight = (point.bookings / maxBookings) * innerHeight;
          return (
            <rect
              key={point.date}
              x={x}
              y={padTop + innerHeight - barHeight}
              width={barWidth}
              height={barHeight}
              rx={2}
              fill="var(--accent)"
              opacity="0.55"
            />
          );
        })}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={revenuePath} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
        {showPrevious ? (
          <path
            d={previousPath}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.8"
          />
        ) : null}
        {tickIndexes.map((index) => {
          const point = points[index]!;
          return (
            <text
              key={point.date}
              x={padX + index * step}
              y={height - 8}
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
              className="fill-muted-foreground font-sans text-[11px]"
            >
              {formatDate(point.date, locale, { style: "short" })}
            </text>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between font-sans text-[11px] text-muted-foreground">
        <span className="tabular">{formatPrice(Math.round(maxRevenue), { locale, currency: "USD" })}</span>
        <span className="tabular">{labels.bookings}: {maxBookings}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ donut */

const DONUT_COLORS = [
  "var(--warning)",
  "var(--primary)",
  "var(--accent)",
  "var(--success)",
  "var(--muted-foreground)",
  "var(--destructive)",
];

export function Donut({
  slices,
  size = 168,
  thickness = 22,
  centerLabel,
  centerValue,
}: {
  slices: { key: string; label: string; count: number }[];
  size?: number;
  thickness?: number;
  centerLabel: string;
  centerValue: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={centerLabel}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          className="stroke-muted"
        />
        {total > 0
          ? slices.map((slice, index) => {
              const length = (slice.count / total) * circumference;
              const dash = `${length} ${circumference - length}`;
              const element = (
                <circle
                  key={slice.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={DONUT_COLORS[index % DONUT_COLORS.length]}
                  strokeWidth={thickness}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return element;
            })
          : null}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl leading-tight tabular">{centerValue}</span>
        <span className="mt-0.5 font-sans text-[11px] text-muted-foreground">{centerLabel}</span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- funnel */

export function FunnelChart({
  steps,
  formatValue,
  stepLabel,
}: {
  steps: { key: string; label: string; value: number; stepPercent: number | null }[];
  formatValue: (value: number) => string;
  stepLabel: (percent: number) => string;
}) {
  const max = Math.max(1, ...steps.map((step) => step.value));
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => {
        const width = Math.max(4, Math.round((step.value / max) * 100));
        return (
          <li key={step.key} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-sans text-sm font-medium">{step.label}</span>
              <span className="font-sans text-xs text-muted-foreground tabular">
                {formatValue(step.value)}
                {index > 0 && step.stepPercent !== null ? ` · ${stepLabel(step.stepPercent)}` : ""}
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary/80"
                style={{ width: `${width}%`, opacity: 1 - index * 0.13 }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- heatmap */

export function Heatmap({
  weeks,
  rows,
  locale,
  label,
  tooltip,
}: {
  weeks: string[];
  rows: { tourId: string; label: string; cells: { weekStart: string; percent: number; sold: number; capacity: number }[] }[];
  locale: string;
  label: string;
  tooltip: (sold: number, capacity: number) => string;
}) {
  const shortWeek = (iso: string) => {
    const [year, month, day] = iso.split("-").map(Number);
    const date = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
    return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
  };
  // Week-of-year label: a month/day string cannot fit a 12-column header on a
  // tablet, the number can (the tooltip carries the full date).
  const weekLabel = (iso: string) => {
    const date = new Date(`${iso}T00:00:00Z`);
    const target = new Date(date.getTime());
    const dayNumber = (target.getUTCDay() + 6) % 7;
    target.setUTCDate(target.getUTCDate() - dayNumber + 3);
    const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
    const firstDay = (firstThursday.getUTCDay() + 6) % 7;
    firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 3);
    const week = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
    return `W${formatNumber(week, locale)}`;
  };

  // A grid, not a <table>: a table's header row can outgrow a narrow viewport
  // and escape the scroll container (found in Phase 7 QA). Grid tracks always
  // stay inside their container.
  return (
    // `relative` keeps the cells' `sr-only` (position:absolute) spans inside
    // the rail; without it they widen the document (lesson L-R71P).
    <div tabIndex={0} className="relative overflow-x-auto">
      <div role="table" aria-label={label} className="font-sans text-xs">
        <div role="row" className="mb-1 grid grid-cols-[7rem_repeat(12,minmax(0,1fr))] gap-1 sm:grid-cols-[12rem_repeat(12,minmax(0,1fr))]">
          <span role="columnheader" />
          {weeks.map((week, index) => (
            <span
              key={week}
              role="columnheader"
              title={shortWeek(week)}
              className="whitespace-nowrap text-center text-[10px] font-medium text-muted-foreground"
            >
              {/* Every fourth label on narrow screens so they never collide. */}
              <span className={index % 4 === 0 ? undefined : "hidden sm:inline"}>{weekLabel(week)}</span>
            </span>
          ))}
        </div>
        {rows.map((row) => (
          <div
            role="row"
            key={row.tourId}
            className="mb-1 grid grid-cols-[7rem_repeat(12,minmax(0,1fr))] gap-1 sm:grid-cols-[12rem_repeat(12,minmax(0,1fr))]"
          >
            <span role="rowheader" className="truncate pe-1 text-start font-medium">
              {row.label}
            </span>
            {row.cells.map((cell) => (
              <span
                key={cell.weekStart}
                role="cell"
                title={`${row.label} · ${shortWeek(cell.weekStart)} · ${tooltip(cell.sold, cell.capacity)}`}
                className="block h-7 w-full rounded-[4px] border border-border/40"
                style={{
                  backgroundColor:
                    cell.capacity === 0
                      ? "var(--muted)"
                      : `color-mix(in oklab, var(--primary) ${Math.max(10, cell.percent)}%, var(--muted))`,
                }}
              >
                <span className="sr-only">{`${cell.percent}%`}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
