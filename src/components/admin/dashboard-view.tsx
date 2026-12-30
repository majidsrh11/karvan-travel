"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BellRing,
  CalendarClock,
  CircleDollarSign,
  Download,
  EyeOff,
  GripVertical,
  MailQuestion,
  MoreHorizontal,
  Plane,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { DASHBOARD_WIDGETS, useAdminUi, type DashboardWidgetId } from "@/stores/admin-store";
import { formatDate, formatNumber, formatPrice, formatRelative } from "@/lib/format";
import { KarvanImage } from "@/components/media/karvan-image";
import type { AdminDashboard, AdminKpi, AdminRange } from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import {
  DeltaChip,
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  StatusPill,
  useAdminQuery,
} from "./ui";
import { ComboChart, Donut, FunnelChart, Heatmap, Sparkline } from "./charts";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const RANGES: AdminRange[] = ["7d", "30d", "90d"];

const ACTION_ICONS = {
  refunds: CircleDollarSign,
  unpaid: CalendarClock,
  reviews: Star,
  leads: MailQuestion,
  passports: ShieldAlert,
} as const;

function kpiValue(kpi: AdminKpi, locale: string): string {
  if (kpi.format === "currency") return formatPrice(kpi.value, { locale, currency: "USD" });
  if (kpi.format === "percent") return `${formatNumber(kpi.value, locale, { maximumFractionDigits: 1 })}%`;
  return formatNumber(kpi.value, locale);
}

export function DashboardView() {
  const t = useTranslations("admin");
  const td = useTranslations("admin.dashboard");
  const locale = useLocale();
  const session = useSession((state) => state.session);
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const range = useAdminUi((state) => state.range);
  const setRange = useAdminUi((state) => state.setRange);
  const compare = useAdminUi((state) => state.compare);
  const setCompare = useAdminUi((state) => state.setCompare);
  const widgetOrder = useAdminUi((state) => state.widgetOrder);
  const hiddenWidgets = useAdminUi((state) => state.hiddenWidgets);
  const moveWidget = useAdminUi((state) => state.moveWidget);
  const dropWidget = useAdminUi((state) => state.dropWidget);
  const toggleWidgetHidden = useAdminUi((state) => state.toggleWidgetHidden);
  const resetWidgets = useAdminUi((state) => state.resetWidgets);
  const widgetConfigs = useAdminUi((state) => state.widgetConfigs);
  const setWidgetConfig = useAdminUi((state) => state.setWidgetConfig);
  const [dragId, setDragId] = React.useState<DashboardWidgetId | null>(null);
  const [configId, setConfigId] = React.useState<DashboardWidgetId | null>(null);

  const query = useAdminQuery<AdminDashboard | null>(
    async () => {
      if (!hydrated) return null;
      return api.admin.dashboard(range);
    },
    [hydrated, range],
  );

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;
  const updatedTime = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(data.updatedAt));

  function exportCsv() {
    const lines: string[] = ["section,key,value"];
    for (const kpi of data.kpis) {
      lines.push(`kpi,${kpi.key},${kpi.value}`);
    }
    lines.push("date,revenueCents,bookings,previousRevenueCents,previousBookings");
    for (const point of data.series) {
      lines.push(
        `${point.date},${point.revenueCents},${point.bookings},${point.previousRevenueCents},${point.previousBookings}`,
      );
    }
    for (const channel of data.channels) {
      lines.push(`channel,${channel.channel},${channel.revenueCents}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `karvan-dashboard-${data.range}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const labels = {
    revenue: td("chart.revenue"),
    bookings: td("chart.bookings"),
    previous: td("chart.previous"),
  };

  const pipelineTotal = data.pipeline.reduce((sum, slice) => sum + slice.count, 0);
  const maxDestinationRevenue = Math.max(1, ...data.destinations.map((row) => row.revenueCents));
  const maxChannelRevenue = Math.max(1, ...data.channels.map((row) => row.revenueCents));

  const funnelSteps = data.funnel.map((step) => ({
    key: step.key,
    label: td(`funnel.${step.key}` as never),
    value: step.value,
    stepPercent: step.stepPercent,
  }));

  const widgetMeta: Record<DashboardWidgetId, { title: string; subtitle: string; wide: boolean }> = {
    departures: {
      title: td("departures.title"),
      subtitle: data.departuresFallback ? td("departures.fallback") : td("departures.subtitle"),
      wide: false,
    },
    pipeline: { title: td("pipeline.title"), subtitle: td("pipeline.subtitle"), wide: false },
    funnel: { title: td("funnel.title"), subtitle: td("funnel.subtitle"), wide: false },
    channels: { title: td("channels.title"), subtitle: td("channels.subtitle"), wide: false },
    destinations: { title: td("destinations.title"), subtitle: td("destinations.subtitle"), wide: true },
    tours: { title: td("tours.title"), subtitle: td("tours.subtitle"), wide: true },
    heatmap: { title: td("heatmap.title"), subtitle: td("heatmap.subtitle"), wide: true },
    actions: { title: td("actions.title"), subtitle: td("actions.subtitle"), wide: false },
    activity: { title: td("activity.title"), subtitle: td("activity.subtitle"), wide: false },
    team: { title: td("team.title"), subtitle: td("team.subtitle"), wide: false },
  };

  function widgetTitle(id: DashboardWidgetId): string {
    return widgetConfigs[id]?.title?.trim() || widgetMeta[id].title;
  }

  /** Apply the saved list length for widgets that render repeated rows. */
  function limitRows<T>(id: DashboardWidgetId, rows: T[]): T[] {
    const limit = widgetConfigs[id]?.limit;
    return limit && limit > 0 ? rows.slice(0, limit) : rows;
  }

  const hasCustomLayout =
    hiddenWidgets.length > 0 ||
    widgetOrder.join(",") !== DASHBOARD_WIDGETS.join(",") ||
    Object.keys(widgetConfigs).length > 0;

  const headerActions = (
    <>
      <div role="group" aria-label={t("range.label")} className="inline-flex rounded-full bg-muted p-1">
        {RANGES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRange(value)}
            aria-pressed={range === value}
            className={cn(
              "min-h-8 rounded-full px-3 font-sans text-xs font-semibold transition-colors",
              "focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
              range === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`range.${value}` as never)}
          </button>
        ))}
      </div>
      <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-border px-3 font-sans text-xs font-medium">
        <input
          type="checkbox"
          checked={compare}
          onChange={(event) => setCompare(event.target.checked)}
          className="size-3.5 accent-[var(--primary)]"
        />
        {t("range.compare")}
      </label>
      {hasCustomLayout ? (
        <button
          type="button"
          onClick={resetWidgets}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {td("widgets.reset")}
        </button>
      ) : null}
      <button
        type="button"
        onClick={exportCsv}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
      >
        <Download className="size-3.5" aria-hidden="true" />
        {td("export")}
      </button>
      <button
        type="button"
        onClick={query.reload}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
      >
        <RefreshCw className="size-3.5" aria-hidden="true" />
        {td("refresh")}
      </button>
    </>
  );

  function widgetControls(id: DashboardWidgetId) {
    const index = widgetOrder.indexOf(id);
    return (
      <div className="flex items-center gap-0.5">
        <span
          draggable
          onDragStart={(event) => {
            setDragId(id);
            event.dataTransfer.effectAllowed = "move";
          }}
          onDragEnd={() => setDragId(null)}
          role="img"
          aria-label={`${td("widgets.drag")} ${widgetMeta[id].title}`}
          title={td("widgets.drag")}
          className="inline-flex size-7 cursor-grab items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </span>
        <details className="relative">
          <summary
            aria-label={`${td("widgets.menu")} ${widgetTitle(id)}`}
          className="inline-flex size-7 cursor-pointer list-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
          </summary>
          <div className="absolute end-0 top-8 z-30 flex w-44 flex-col gap-0.5 rounded-[var(--radius-card)] border border-border bg-card p-1 shadow-lg">
            <button
              type="button"
              onClick={() => setConfigId(id)}
              className="inline-flex min-h-8 items-center gap-2 rounded px-2 text-start font-sans text-xs hover:bg-muted"
            >
              <Settings className="size-3.5" aria-hidden="true" />
              {td("widgets.configure")}
            </button>
            <button
              type="button"
              onClick={() => moveWidget(id, -1)}
              disabled={index <= 0}
              className="inline-flex min-h-8 items-center gap-2 rounded px-2 text-start font-sans text-xs hover:bg-muted disabled:opacity-40"
            >
              <ArrowUp className="size-3.5" aria-hidden="true" />
              {td("widgets.moveUp")}
            </button>
            <button
              type="button"
              onClick={() => moveWidget(id, 1)}
              disabled={index < 0 || index >= widgetOrder.length - 1}
              className="inline-flex min-h-8 items-center gap-2 rounded px-2 text-start font-sans text-xs hover:bg-muted disabled:opacity-40"
            >
              <ArrowDown className="size-3.5" aria-hidden="true" />
              {td("widgets.moveDown")}
            </button>
            <button
              type="button"
              onClick={() => toggleWidgetHidden(id)}
              className="inline-flex min-h-8 items-center gap-2 rounded px-2 text-start font-sans text-xs hover:bg-muted"
            >
              <EyeOff className="size-3.5" aria-hidden="true" />
              {td("widgets.hide")}
            </button>
          </div>
        </details>
      </div>
    );
  }

  function widgetBody(id: DashboardWidgetId): React.ReactNode {
    switch (id) {
      case "departures":
        return data.departures.length === 0 ? (
          <EmptyState title={td("departures.none")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {limitRows(id, data.departures).map((departure) => {
              const fill = departure.capacity ? Math.round((departure.sold / departure.capacity) * 100) : 0;
              return (
                <li key={departure.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    {departure.image ? (
                      <KarvanImage
                        id={departure.image}
                        locale={locale}
                        fill
                        sizes="48px"
                        className="absolute inset-0 h-full w-full"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-sans text-sm font-semibold">
                        {locale === "fa" ? departure.tourTitle.fa : departure.tourTitle.en}
                      </p>
                      <StatusPill kind="departure" status={departure.status} className="hidden sm:inline-flex" />
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 font-sans text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Plane className="size-3" aria-hidden="true" />
                        {formatDate(departure.startDate, locale)}
                      </span>
                      <span>·</span>
                      <span>{departure.guideName ?? td("departures.noGuide")}</span>
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, fill)}%` }} />
                      </div>
                      <span className="font-sans text-[11px] text-muted-foreground tabular">
                        {td("departures.seats", {
                          sold: formatNumber(departure.sold, locale),
                          capacity: formatNumber(departure.capacity, locale),
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="font-sans text-[11px] font-semibold text-muted-foreground tabular">
                      {td("departures.paid", { percent: formatNumber(departure.paidPercent, locale) })}
                    </span>
                    <Link
                      href={`/admin/departures/${departure.id}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
                    >
                      {td("departures.open")}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        );

      case "pipeline":
        return (
          <div className="flex flex-col items-center gap-4">
            <Donut
              slices={data.pipeline.map((slice) => ({
                key: slice.status,
                label: slice.status,
                count: slice.count,
              }))}
              centerLabel={td("pipeline.total")}
              centerValue={formatNumber(pipelineTotal, locale)}
            />
            <ul className="grid w-full grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
              {data.pipeline.map((slice) => (
                <li key={slice.status} className="flex items-center justify-between gap-2">
                  <StatusPill kind="booking" status={slice.status} />
                  <span className="font-sans text-xs text-muted-foreground tabular">
                    {formatNumber(slice.count, locale)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );

      case "funnel":
        return (
          <>
            <FunnelChart
              steps={funnelSteps}
              formatValue={(value) => formatNumber(value, locale)}
              stepLabel={(percent) => td("funnel.step", { percent: formatNumber(percent, locale) })}
            />
            <p className="mt-4 font-sans text-[11px] leading-relaxed text-muted-foreground">{td("funnel.note")}</p>
          </>
        );

      case "channels":
        return data.channels.every((row) => row.bookings === 0) ? (
          <EmptyState title={td("channels.empty")} />
        ) : (
          <ul className="flex flex-col gap-3">
            {limitRows(id, data.channels).map((row) => (
              <li key={row.channel}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-sans text-sm font-medium">
                    {t(`status.channel.${row.channel}` as never)}
                  </span>
                  <span className="font-sans text-xs text-muted-foreground tabular">
                    {formatPrice(row.revenueCents, { locale, currency: "USD" })} ·{" "}
                    {td("channels.share", { percent: formatNumber(row.sharePercent, locale) })}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${Math.max(2, Math.round((row.revenueCents / maxChannelRevenue) * 100))}%` }}
                  />
                </div>
                <p className="mt-1 font-sans text-[11px] text-muted-foreground">
                  {td("channels.bookings", { count: formatNumber(row.bookings, locale) })}
                </p>
              </li>
            ))}
          </ul>
        );

      case "destinations":
        return data.destinations.length === 0 ? (
          <EmptyState title={td("destinations.empty")} />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="relative h-56 overflow-hidden rounded-[var(--radius-card)] border border-border bg-primary-soft/40">
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
                aria-hidden="true"
              />
              {data.destinations.map((row) => {
                const left = ((row.lng + 180) / 360) * 100;
                const top = ((90 - row.lat) / 180) * 100;
                const size = 22 + (row.revenueCents / maxDestinationRevenue) * 34;
                return (
                  <span
                    key={row.id}
                    title={`${locale === "fa" ? row.name.fa : row.name.en} · ${formatPrice(row.revenueCents, { locale, currency: "USD" })}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/40 bg-card/90 shadow-sm"
                    style={{
                      left: `${Math.min(94, Math.max(6, left))}%`,
                      top: `${Math.min(90, Math.max(10, top))}%`,
                      width: size,
                      height: size,
                    }}
                  >
                    <span className="sr-only">{row.countryCode}</span>
                  </span>
                );
              })}
              <span className="absolute bottom-2 start-3 font-sans text-[10px] text-muted-foreground">
                {td("destinations.ranked")}
              </span>
            </div>
            <ul className="flex flex-col divide-y divide-border">
              {limitRows(id, data.destinations).map((row, index) => (
                <li key={row.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="w-4 shrink-0 font-sans text-xs text-muted-foreground tabular">
                    {formatNumber(index + 1, locale)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-sans text-sm font-medium">
                      {locale === "fa" ? row.name.fa : row.name.en}
                    </span>
                    <span className="font-sans text-[11px] text-muted-foreground">{row.countryCode}</span>
                  </span>
                  <span className="shrink-0 text-end">
                    <span className="block font-sans text-sm tabular">
                      {formatPrice(row.revenueCents, { locale, currency: "USD" })}
                    </span>
                    <span
                      className={cn(
                        "font-sans text-[11px] tabular",
                        row.growthPercent >= 0 ? "text-success" : "text-destructive",
                      )}
                    >
                      {row.growthPercent >= 0 ? "+" : ""}
                      {formatNumber(row.growthPercent, locale, { maximumFractionDigits: 1 })}%
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );

      case "tours":
        return data.tours.length === 0 ? (
          <EmptyState title={td("tours.empty")} />
        ) : (
          <div tabIndex={0} className="relative overflow-x-auto">
            <table className="w-full min-w-[620px] font-sans text-sm">
              <thead>
                <tr className="border-b border-border text-start font-sans text-xs text-muted-foreground">
                  <th scope="col" className="pb-2 text-start font-medium">
                    {td("tours.tour")}
                  </th>
                  <th scope="col" className="pb-2 text-end font-medium">
                    {td("tours.bookings")}
                  </th>
                  <th scope="col" className="pb-2 text-end font-medium">
                    {td("tours.revenue")}
                  </th>
                  <th scope="col" className="pb-2 text-end font-medium">
                    {td("tours.rating")}
                  </th>
                  <th scope="col" className="pb-2 text-end font-medium">
                    {td("tours.occupancy")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {limitRows(id, data.tours).map((row) => (
                  <tr key={row.id}>
                    <td className="max-w-[260px] truncate py-2.5 pe-3">{locale === "fa" ? row.title.fa : row.title.en}</td>
                    <td className="py-2.5 text-end tabular">{formatNumber(row.bookings, locale)}</td>
                    <td className="py-2.5 text-end tabular">
                      {formatPrice(row.revenueCents, { locale, currency: "USD" })}
                    </td>
                    <td className="py-2.5 text-end tabular">
                      {formatNumber(row.rating, locale, { maximumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 text-end tabular">
                      {formatNumber(row.occupancyPercent, locale, { maximumFractionDigits: 1 })}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case "heatmap":
        return data.heatmap.length === 0 ? (
          <EmptyState title={td("heatmap.empty")} />
        ) : (
          <Heatmap
            weeks={data.heatmapWeeks}
            locale={locale}
            label={td("heatmap.title")}
            tooltip={(sold, capacity) =>
              td("heatmap.tooltip", {
                sold: formatNumber(sold, locale),
                capacity: formatNumber(capacity, locale),
              })
            }
            rows={data.heatmap.map((row) => ({
              tourId: row.tourId,
              label: locale === "fa" ? row.title.fa : row.title.en,
              cells: row.weeks,
            }))}
          />
        );

      case "actions":
        return (
          <ul className="flex flex-col divide-y divide-border">
            {limitRows(id, data.actions).map((action) => {
              const Icon = ACTION_ICONS[action.key];
              return (
                <li key={action.key} className="first:pt-0 last:pb-0">
                  <Link
                    href={action.href}
                    className="flex items-center gap-3 rounded-lg py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-sm font-medium">{td(`actions.${action.key}` as never)}</p>
                      <p className="font-sans text-[11px] text-muted-foreground">
                        {td("actions.count", { count: formatNumber(action.count, locale) })}
                        {action.amountCents !== null
                          ? ` · ${td("actions.amount", {
                              amount: formatPrice(action.amountCents, { locale, currency: "USD" }),
                            })}`
                          : ""}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-sans text-[11px] font-semibold text-primary">
                      {td("actions.open")}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        );

      case "activity":
        return (
          <ul className="flex flex-col divide-y divide-border">
            {limitRows(id, data.activity).map((row) => (
              <li key={row.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                <BellRing className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-xs">
                    <span className="font-semibold">{row.actorName}</span> {row.action.replace(/[._]/g, " ")}
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground">
                    {row.entity} · {formatRelative(row.createdAt, locale)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        );

      case "team":
        return (
          <ul className="flex flex-col gap-3">
            {limitRows(id, data.team).map((member) => (
              <li key={member.id} className="flex items-center gap-2.5">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-sans text-[11px] font-semibold text-primary">
                  {member.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-sm font-medium">{member.name}</p>
                  <p className="font-sans text-[11px] text-muted-foreground">
                    {td("team.lastActive", { time: formatRelative(member.lastActiveAt, locale) })}
                  </p>
                </div>
                <StatusPill kind="role" status={member.role} />
              </li>
            ))}
          </ul>
        );
    }
  }

  const visibleWidgets = widgetOrder.filter((id) => !hiddenWidgets.includes(id));

  return (
    <div className="min-w-0">
      <PageHeader
        title={td("greeting", { name: session?.name ?? "" })}
        lede={td("lede")}
        action={headerActions}
      >
        <p className="-mt-2 font-sans text-xs text-muted-foreground">
          {formatDate(data.periodStart, locale)} — {formatDate(data.periodEnd, locale)} ·{" "}
          {td("updated", { time: updatedTime })}
        </p>
      </PageHeader>

      {/* KPI row */}
      <section aria-label={td("kpi.gross")} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.kpis.map((kpi) => {
          const tone = kpi.deltaPercent >= 0 ? "text-success" : "text-destructive";
          return (
            <Panel key={kpi.key} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-xs font-medium text-muted-foreground">
                    {td(`kpi.${kpi.key}` as never)}
                  </p>
                  <p className="mt-1 font-display text-2xl leading-tight tabular" title={kpiValue(kpi, locale)}>
                    {kpiValue(kpi, locale)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span title={td("kpiHint", { days: range === "7d" ? 7 : range === "30d" ? 30 : 90 })}>
                      <DeltaChip value={kpi.deltaPercent} />
                    </span>
                    <span className="font-sans text-[11px] text-muted-foreground">{t("range.previous")}</span>
                  </div>
                </div>
                <Sparkline points={kpi.series} className={tone} />
              </div>
            </Panel>
          );
        })}
      </section>

      {/* Chart */}
      <Panel title={td("chart.title")} subtitle={td("chart.subtitle")} className="mt-4">
        {data.series.length === 0 ? (
          <EmptyState title={td("chart.empty")} />
        ) : (
          <ComboChart
            points={data.series}
            locale={locale}
            showPrevious={compare}
            labels={labels}
            label={td("chart.title")}
          />
        )}
      </Panel>

      {/* Widgets — reorder, hide and reset from the widget menu or drag handle */}
      {hiddenWidgets.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border px-3 py-2">
          <span className="font-sans text-xs font-medium text-muted-foreground">{td("widgets.hidden")}:</span>
          {hiddenWidgets.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggleWidgetHidden(id)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
            >
              {widgetMeta[id].title}
              <span className="text-primary">{td("widgets.show")}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {visibleWidgets.map((id) => (
          <div
            key={id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (dragId && dragId !== id) dropWidget(dragId, id);
              setDragId(null);
            }}
            className={cn(
              "min-w-0 rounded-[var(--radius-card)] transition-shadow",
              widgetMeta[id].wide && "lg:col-span-2",
              dragId && dragId !== id && "ring-2 ring-primary/25",
              dragId === id && "opacity-60",
            )}
          >
            <Panel
              title={widgetTitle(id)}
              subtitle={widgetMeta[id].subtitle}
              action={widgetControls(id)}
              bodyClassName={id === "tours" || id === "heatmap" ? "min-w-0 overflow-hidden" : "min-w-0"}
            >
              {widgetBody(id)}
            </Panel>
          </div>
        ))}
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 font-sans text-[11px] text-muted-foreground">
        <Users className="size-3.5" aria-hidden="true" />
        {t("workspace.name")} — {t("workspace.office")}
        <ArrowUpRight className="size-3" aria-hidden="true" />
      </p>

      {configId ? (
        <WidgetConfigDialog
          key={configId}
          title={widgetTitle(configId)}
          config={widgetConfigs[configId] ?? {}}
          onClose={() => setConfigId(null)}
          onSave={(config) => {
            setWidgetConfig(configId, config);
            setConfigId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function WidgetConfigDialog({
  title,
  config,
  onClose,
  onSave,
}: {
  title: string;
  config: { title?: string; limit?: number };
  onClose: () => void;
  onSave: (config: { title?: string; limit?: number }) => void;
}) {
  const td = useTranslations("admin.dashboard");
  const [customTitle, setCustomTitle] = React.useState(config.title ?? "");
  const [limitInput, setLimitInput] = React.useState(config.limit ? String(config.limit) : "");

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={td("widgets.config.cancel")}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={`${td("widgets.config.title")} — ${title}`}
        onSubmit={(event) => {
          event.preventDefault();
          const limit = Number.parseInt(limitInput, 10);
          onSave({
            title: customTitle.trim() || undefined,
            limit: Number.isFinite(limit) && limit > 0 ? limit : undefined,
          });
        }}
        className="relative flex w-full max-w-sm flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-2xl"
      >
        <h2 className="font-display text-lg leading-tight">
          {td("widgets.config.title")} · {title}
        </h2>
        <label className="flex flex-col gap-1">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">
            {td("widgets.config.titleLabel")}
          </span>
          <input
            name="widget-title"
            value={customTitle}
            onChange={(event) => setCustomTitle(event.target.value)}
            placeholder={td("widgets.config.titlePlaceholder")}
            className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">
            {td("widgets.config.limitLabel")}
          </span>
          <input
            name="widget-limit"
            type="number"
            min={1}
            max={50}
            value={limitInput}
            onChange={(event) => setLimitInput(event.target.value)}
            placeholder={td("widgets.config.limitPlaceholder")}
            className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
          <span className="font-sans text-[11px] text-muted-foreground">
            {td("widgets.config.limitHint")}
          </span>
        </label>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            {td("widgets.config.cancel")}
          </button>
          <button
            type="submit"
            className="min-h-9 rounded-full bg-primary px-3.5 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
          >
            {td("widgets.config.save")}
          </button>
        </div>
      </form>
    </div>
  );
}
