"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { ArrowLeft, Eye, Star } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import type { AdminTourDetail } from "@/lib/schemas/admin";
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
import { subscribeNoop, getClientSnapshot, getServerSnapshot } from "./shared";

export function TourOverviewView() {
  const t = useTranslations("admin.tours");
  const locale = useLocale();
  const routeParams = useParams<{ id: string }>();
  const id = typeof routeParams?.id === "string" ? decodeURIComponent(routeParams.id) : "";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<AdminTourDetail | null>(async () => {
    if (!hydrated || !id) return null;
    return api.admin.tours.byId(id);
  }, [hydrated, id]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;

  const detail = query.data;
  if (!detail) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title={t("notFound")} lede={t("notFoundLede")} />
        <p className="mt-4 text-center">
          <Link href="/admin/tours" className="font-sans text-sm text-primary hover:underline">
            {t("actions.backToList")}
          </Link>
        </p>
      </div>
    );
  }

  const tour = detail.tour;
  const title = tour.title[locale === "fa" ? "fa" : "en"];

  const departureColumns: DataTableColumn<(typeof detail.upcomingDepartures)[number]>[] = [
    {
      key: "dates",
      header: t("overview.departureColumns.dates"),
      className: "whitespace-nowrap",
      sortValue: (row) => row.startDate,
      render: (row) => (
        <Link href={`/admin/departures/${row.id}`} className="font-sans text-xs font-semibold text-primary hover:underline">
          {formatDate(row.startDate, locale, { style: "short" })}
        </Link>
      ),
    },
    {
      key: "seats",
      header: t("overview.departureColumns.seats"),
      align: "end",
      sortValue: (row) => row.sold,
      render: (row) => (
        <span className="font-sans text-xs tabular">
          {row.sold}/{row.capacity}
        </span>
      ),
    },
    {
      key: "status",
      header: t("overview.departureColumns.status"),
      render: (row) => <StatusPill kind="departure" status={row.status} />,
    },
    {
      key: "revenue",
      header: t("overview.departureColumns.revenue"),
      align: "end",
      sortValue: (row) => row.revenueCents,
      render: (row) => (
        <span className="font-sans text-xs tabular">{formatPrice(row.revenueCents, { locale, currency: "USD" })}</span>
      ),
    },
  ];

  const bookingColumns: DataTableColumn<(typeof detail.recentBookings)[number]>[] = [
    {
      key: "ref",
      header: t("overview.bookingColumns.ref"),
      render: (row) => (
        <Link href={`/admin/bookings/${row.ref}`} className="font-mono text-xs font-semibold text-primary hover:underline">
          {row.ref}
        </Link>
      ),
    },
    {
      key: "customer",
      header: t("overview.bookingColumns.customer"),
      render: (row) => <span className="block max-w-40 truncate text-xs">{row.customerName}</span>,
    },
    {
      key: "total",
      header: t("overview.bookingColumns.total"),
      align: "end",
      sortValue: (row) => row.totalCents,
      render: (row) => (
        <span className="font-sans text-xs tabular">{formatPrice(row.totalCents, { locale, currency: "USD" })}</span>
      ),
    },
    {
      key: "status",
      header: t("overview.bookingColumns.status"),
      render: (row) => <StatusPill kind="booking" status={row.status} />,
    },
  ];

  const card = () => null;

  return (
    <>
      <PageHeader
        title={title}
        lede={tour.summary[locale === "fa" ? "fa" : "en"]}
        action={
          <>
            <StatusPill kind="booking" status={tour.published ? "published" : "draft"} label={tour.published ? t("status.published") : t("status.draft")} />
            <Link
              href="/admin/tours"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              {t("actions.backToList")}
            </Link>
            <Link
              href={`/admin/tours/${tour.id}/edit`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <Eye className="size-3.5" aria-hidden="true" />
              {t("actions.edit")}
            </Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { key: "views", value: formatNumber(detail.performance.views, locale) },
          { key: "conversion", value: `${detail.performance.conversionPercent}%` },
          { key: "revenue", value: formatPrice(detail.performance.revenueCents, { locale, currency: "USD" }) },
          { key: "occupancy", value: `${detail.performance.occupancyPercent}%` },
          { key: "rating", value: detail.performance.ratingAvg > 0 ? detail.performance.ratingAvg.toFixed(1) : "—" },
          { key: "reviews", value: formatNumber(detail.performance.ratingCount, locale) },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`overview.kpi.${item.key}`)}
            </p>
            <p className="mt-1 font-display text-xl tabular">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title={t("overview.departures")} subtitle={t("overview.departuresLede")}>
          {detail.upcomingDepartures.length === 0 ? (
            <EmptyState title={t("overview.noDepartures")} />
          ) : (
            <DataTable
              label={t("overview.departures")}
              rows={detail.upcomingDepartures}
              columns={departureColumns}
              getRowKey={(row) => row.id}
              renderCard={card}
            />
          )}
        </Panel>
        <Panel title={t("overview.bookings")} subtitle={t("overview.bookingsLede")}>
          {detail.recentBookings.length === 0 ? (
            <EmptyState title={t("overview.noBookings")} />
          ) : (
            <DataTable
              label={t("overview.bookings")}
              rows={detail.recentBookings}
              columns={bookingColumns}
              getRowKey={(row) => row.id}
              renderCard={card}
            />
          )}
        </Panel>
      </div>

      <Panel title={t("overview.reviews")} subtitle={t("overview.reviewsLede")}>
        {detail.reviews.length === 0 ? (
          <EmptyState title={t("overview.noReviews")} />
        ) : (
          <ul className="flex flex-col gap-3">
            {detail.reviews.map((review) => (
              <li key={review.id} className="rounded-[var(--radius-control)] border border-border/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 font-sans text-sm font-medium">
                    <Star className="size-3.5 text-warning" aria-hidden="true" />
                    {review.rating.toFixed(1)}
                  </span>
                  <span className="font-sans text-[11px] text-muted-foreground">
                    {formatDate(review.createdAt.slice(0, 10), locale, { style: "short" })}
                  </span>
                </div>
                <p className="mt-1 font-sans text-sm font-medium">{review.title}</p>
                <p className="mt-0.5 font-sans text-xs text-muted-foreground">{review.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
