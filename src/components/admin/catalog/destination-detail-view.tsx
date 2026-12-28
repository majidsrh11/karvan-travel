"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminDestinationDetail } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { DestinationDialog } from "./catalog-dialogs";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function DestinationDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.destinations");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [editing, setEditing] = React.useState(false);

  const query = useAdminQuery<AdminDestinationDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.destinations.byId(id);
  }, [hydrated, id]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;

  const data = query.data;
  const dest = data.destination;

  return (
    <>
      <PageHeader
        title={dest.name[locale === "fa" ? "fa" : "en"]}
        lede={dest.summary[locale === "fa" ? "fa" : "en"]}
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {t("actions.edit")}
            </button>
            <Link
              href="/admin/destinations"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t("actions.back")}
            </Link>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { key: "tours", value: data.tours.length },
          { key: "stays", value: data.stays.length },
          { key: "bookings", value: data.bookingsCount },
          { key: "revenue", value: data.revenueCents },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`detail.kpis.${item.key}`)}
            </p>
            <p className="mt-1 font-display text-2xl tabular">
              {item.key === "revenue"
                ? formatPrice(item.value, { locale, currency: "USD" })
                : formatNumber(item.value, locale)}
            </p>
          </div>
        ))}
      </div>

      <Panel className="mb-4" title={t("detail.climate")} bodyClassName="flex flex-col gap-2">
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.bestMonths")}: {dest.bestMonths.join(", ")}
        </p>
        <p className="font-sans text-xs text-muted-foreground">
          {dest.visaNote[locale === "fa" ? "fa" : "en"]}
        </p>
      </Panel>

      <Panel className="mb-4" title={t("detail.tours")} bodyClassName="flex flex-col gap-2">
        {data.tours.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noTours")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {data.tours.map((tour) => (
              <li key={tour.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <Link href={`/admin/tours/${tour.id}`} className="min-w-0 flex-1 truncate font-sans text-sm font-medium hover:text-primary">
                  {tour.title[locale === "fa" ? "fa" : "en"]}
                </Link>
                <span className="font-sans text-xs tabular text-muted-foreground">
                  {formatPrice(tour.basePriceCents, { locale, currency: "USD" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("detail.stays")} bodyClassName="flex flex-col gap-2">
        {data.stays.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noStays")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {data.stays.map((stay) => (
              <li key={stay.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-sans text-sm font-medium">
                  {stay.name[locale === "fa" ? "fa" : "en"]}
                </span>
                <span className="font-sans text-xs tabular text-muted-foreground">
                  {stay.stars}★ · {stay.rating.toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {editing ? (
        <DestinationDialog
          initial={dest}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            query.reload();
          }}
        />
      ) : null}
    </>
  );
}