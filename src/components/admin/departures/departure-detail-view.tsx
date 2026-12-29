"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Pencil, UserCheck, Users } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber } from "@/lib/format";
import type {
  AdminDepartureDetail,
  AdminDepartureOptions,
  AdminDeparturePassenger,
} from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  StatusPill,
  useAdminQuery,
} from "../ui";
import { DataTable, type DataTableColumn } from "../data-table";
import { DepartureEditDialog } from "./departure-edit-dialog";
import {
  capacityTone,
  getClientSnapshot,
  getServerSnapshot,
  money,
  subscribeNoop,
} from "./shared";

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-1 font-display text-xl tabular", tone)}>{value}</p>
    </div>
  );
}

export function DepartureDetailView() {
  const t = useTranslations("admin.departures");
  const locale = useLocale();
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [editing, setEditing] = React.useState(false);
  const query = useAdminQuery<{ detail: AdminDepartureDetail; options: AdminDepartureOptions } | null>(
    async () => {
      if (!hydrated || !id) return null;
      const [detail, options] = await Promise.all([
        api.admin.departures.byId(id),
        api.admin.departures.options(),
      ]);
      if (!detail) return null;
      return { detail, options };
    },
    [hydrated, id],
  );

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;

  const detail = query.data?.detail;
  const options = query.data?.options;
  if (!detail || !options) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title={t("notFound")} lede={t("notFoundLede")} />
        <p className="mt-4 text-center">
          <Link href="/admin/departures" className="font-sans text-sm text-primary hover:underline">
            {t("actions.back")}
          </Link>
        </p>
      </div>
    );
  }

  const row = detail.row;
  const title = detail.tour.title[locale === "fa" ? "fa" : "en"];
  const destinationName = detail.destination?.name[locale === "fa" ? "fa" : "en"];
  const hiddenPassports = detail.passengers.filter((passenger) => passenger.missing).length;

  const columns: DataTableColumn<AdminDeparturePassenger>[] = [
    {
      key: "name",
      header: t("passengers.name"),
      sortValue: (passenger) => passenger.name,
      render: (passenger) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{passenger.name}</span>
          <span className="font-sans text-[11px] text-muted-foreground">
            {t(`passengers.kind.${passenger.kind}`)}
          </span>
        </span>
      ),
    },
    {
      key: "booking",
      header: t("passengers.booking"),
      sortValue: (passenger) => passenger.bookingRef,
      render: (passenger) => (
        <Link
          href={`/admin/bookings/${passenger.bookingRef}`}
          className="whitespace-nowrap font-mono text-xs font-semibold text-primary underline-offset-2 hover:underline"
        >
          {passenger.bookingRef}
        </Link>
      ),
    },
    {
      key: "customer",
      header: t("passengers.customer"),
      sortValue: (passenger) => passenger.customerName,
      render: (passenger) => <span className="block max-w-44 truncate">{passenger.customerName}</span>,
    },
    {
      key: "nationality",
      header: t("passengers.nationality"),
      render: (passenger) => (
        <span className="text-xs">{passenger.nationality ?? "—"}</span>
      ),
    },
    {
      key: "passport",
      header: t("passengers.passport"),
      render: (passenger) =>
        passenger.passportLast4 ? (
          <span className="whitespace-nowrap font-mono text-xs">•••• {passenger.passportLast4}</span>
        ) : (
          <span className="whitespace-nowrap rounded-full bg-warning/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-warning">
            {t("passengers.missing")}
          </span>
        ),
    },
    {
      key: "dietary",
      header: t("passengers.dietary"),
      render: (passenger) => (
        <span className="text-xs text-muted-foreground">{passenger.dietary ?? "—"}</span>
      ),
    },
    {
      key: "status",
      header: t("passengers.status"),
      sortValue: (passenger) => passenger.status,
      render: (passenger) => <StatusPill kind="booking" status={passenger.status} />,
    },
  ];

  const card = (passenger: AdminDeparturePassenger) => (
    <div className="flex flex-col gap-1.5 rounded-[var(--radius-card)] border border-border bg-card p-3.5 shadow-sm">
      <span className="flex items-center justify-between gap-2">
        <span className="truncate font-sans text-sm font-medium">{passenger.name}</span>
        <StatusPill kind="booking" status={passenger.status} />
      </span>
      <span className="font-sans text-[11px] text-muted-foreground">
        {t(`passengers.kind.${passenger.kind}`)} · {passenger.customerName}
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs">
        <Link
          href={`/admin/bookings/${passenger.bookingRef}`}
          className="font-mono text-[11px] font-semibold text-primary underline-offset-2 hover:underline"
        >
          {passenger.bookingRef}
        </Link>
        {passenger.passportLast4 ? (
          <span className="font-mono text-[11px] text-muted-foreground">
            •••• {passenger.passportLast4}
          </span>
        ) : (
          <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">
            {t("passengers.missing")}
          </span>
        )}
      </span>
    </div>
  );

  return (
    <>
      <PageHeader
        title={title}
        lede={`${formatDate(row.startDate, locale)} – ${formatDate(row.endDate, locale)} · ${
          destinationName ?? t("columns.noDestination")
        }`}
        action={
          <>
            <StatusPill kind="departure" status={row.status} />
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {t("actions.edit")}
            </button>
            <Link
              href="/admin/departures"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              {t("actions.back")}
            </Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label={t("detail.seats")}
          value={t("columns.seatCount", { sold: row.sold, capacity: row.capacity })}
        />
        <Stat
          label={t("detail.remaining")}
          value={
            row.remaining === 0 ? t("columns.full") : formatNumber(row.remaining, locale)
          }
          tone={row.remaining === 0 ? "text-destructive" : row.remaining <= 3 ? "text-warning" : undefined}
        />
        <Stat label={t("detail.passengers")} value={formatNumber(detail.passengers.length, locale)} />
        <Stat label={t("detail.revenue")} value={money(row.revenueCents, locale)} />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Panel title={t("detail.capacity")} subtitle={t("detail.capacityLede")}>
          <div className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <p className="font-display text-3xl leading-none tabular">
                {formatNumber(row.fillPercent, locale)}
                <span className="ms-0.5 font-sans text-sm text-muted-foreground">%</span>
              </p>
              <span className="font-sans text-xs text-muted-foreground">
                {t("columns.seatCount", { sold: row.sold, capacity: row.capacity })}
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
              <span
                className={cn("block h-full", capacityTone(row))}
                style={{ width: `${Math.min(100, row.fillPercent)}%` }}
                aria-hidden="true"
              />
              <span
                className="block h-full bg-muted-foreground/30"
                style={{ width: `${(row.held / row.capacity) * 100}%` }}
                aria-hidden="true"
              />
            </div>
            <dl className="grid grid-cols-2 gap-2 font-sans text-sm sm:grid-cols-4">
              {[
                { key: "sold", value: row.sold },
                { key: "held", value: row.held },
                { key: "remaining", value: row.remaining },
                { key: "waitlist", value: row.waitlist },
              ].map((item) => (
                <div key={item.key} className="rounded-[var(--radius-control)] border border-border p-2">
                  <dt className="font-sans text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t(`detail.${item.key}`)}
                  </dt>
                  <dd className="mt-0.5 font-sans text-sm font-semibold tabular">
                    {formatNumber(item.value, locale)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="font-sans text-[11px] text-muted-foreground">
              {t("detail.remainingFormula", {
                capacity: formatNumber(row.capacity, locale),
                sold: formatNumber(row.sold, locale),
                held: formatNumber(row.held, locale),
              })}
            </p>
          </div>
        </Panel>

        <Panel title={t("detail.trip")}>
          <dl className="flex flex-col gap-2 font-sans text-sm">
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" />
                {t("detail.destination")}
              </dt>
              <dd className="text-end font-medium">{destinationName ?? t("columns.noDestination")}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {t("detail.dates")}
              </dt>
              <dd className="whitespace-nowrap text-end">
                {formatDate(row.startDate, locale, { style: "short" })} –{" "}
                {formatDate(row.endDate, locale, { style: "short" })}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("detail.duration")}</dt>
              <dd>{t("columns.dayCount", { count: row.durationDays })}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <UserCheck className="size-3.5" aria-hidden="true" />
                {t("detail.guide")}
              </dt>
              <dd className="text-end">
                {detail.guide
                  ? `${detail.guide.name} · ${detail.guide.languages.join(", ")}`
                  : t("columns.noGuide")}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("detail.price")}</dt>
              <dd className="tabular">
                {money(row.priceCents, locale)}
                {row.priceIsOverride ? (
                  <span className="ms-1.5 rounded-full bg-muted px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground">
                    {t("detail.override")}
                  </span>
                ) : null}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" />
                {t("detail.party")}
              </dt>
              <dd>
                {t("peek.party", {
                  adults: detail.party.adults,
                  children: detail.party.children,
                  infants: detail.party.infants,
                })}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("detail.bookings")}</dt>
              <dd className="tabular">{formatNumber(detail.bookings.length, locale)}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <Panel
        className="mb-4"
        title={t("passengers.title")}
        subtitle={t("passengers.summary", {
          count: detail.passengers.length,
          missing: hiddenPassports,
        })}
      >
        {detail.passengers.length === 0 ? (
          <EmptyState title={t("passengers.empty")} lede={t("passengers.emptyLede")} />
        ) : (
          <DataTable
            label={t("passengers.title")}
            rows={detail.passengers}
            columns={columns}
            getRowKey={(passenger) => passenger.id}
            renderCard={card}
          />
        )}
      </Panel>

      <Panel title={t("bookings.title")} subtitle={t("bookings.summary", { count: detail.bookings.length })}>
        {detail.bookings.length === 0 ? (
          <EmptyState title={t("bookings.empty")} lede={t("bookings.emptyLede")} />
        ) : (
          <ul className="flex flex-col gap-2">
            {detail.bookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border/60 px-3 py-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Link
                    href={`/admin/bookings/${booking.ref}`}
                    className="font-mono text-xs font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {booking.ref}
                  </Link>
                  <span className="truncate font-sans text-sm">{booking.customerName}</span>
                </span>
                <span className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
                  <span className="tabular">{t("bookings.pax", { count: booking.pax })}</span>
                  <span className="tabular">{money(booking.totalCents, locale)}</span>
                  <StatusPill kind="booking" status={booking.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {editing ? (
        <DepartureEditDialog
          detail={detail}
          options={options}
          onClose={() => setEditing(false)}
          onSaved={() => query.reload()}
        />
      ) : null}
    </>
  );
}
