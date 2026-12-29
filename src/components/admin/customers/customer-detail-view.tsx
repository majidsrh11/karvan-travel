"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminCustomerDetail } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { CustomerEditDialog } from "./customer-edit-dialog";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function CustomerDetailView({ id }: { id: string }) {
  const t = useTranslations("admin.customers");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [editing, setEditing] = React.useState(false);
  const query = useAdminQuery<AdminCustomerDetail | null>(async () => {
    if (!hydrated) return null;
    return api.admin.customers.byId(id);
  }, [hydrated, id]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;
  if (!query.data) return <EmptyState title={t("detail.notFound")} lede={id} />;

  const data = query.data;
  const c = data.customer;

  return (
    <>
      <PageHeader
        title={`${c.firstName} ${c.lastName}`}
        lede={c.email}
        action={
          <Link
            href="/admin/customers"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t("actions.back")}
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { key: "bookings", value: data.totalBookings },
          { key: "revenue", value: data.totalRevenueCents },
          { key: "travelers", value: data.travelers.length },
          { key: "reviews", value: data.reviews.length },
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

      <Panel
        className="mb-4"
        title={t("detail.profile")}
        bodyClassName="flex flex-col gap-2"
        action={
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          >
            <Pencil className="size-3" aria-hidden="true" />
            {t("edit.action")}
          </button>
        }
      >
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.tier")}: {c.tier}
        </p>
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.country")}: {c.country}
        </p>
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.ltv")}: {formatPrice(c.ltvCents, { locale, currency: "USD" })}
        </p>
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.marketing")}: {c.marketingOptIn ? t("detail.optedIn") : t("detail.optedOut")}
        </p>
        <p className="font-sans text-xs text-muted-foreground">
          {t("detail.since")}: {c.createdAt.slice(0, 10)}
        </p>
      </Panel>

      <Panel className="mb-4" title={t("detail.travelers")} bodyClassName="flex flex-col gap-2">
        {data.travelers.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noTravelers")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {data.travelers.map((tr) => (
              <li key={tr.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-sans text-sm font-medium">
                  {tr.firstName} {tr.lastName}
                </span>
                <span className="font-sans text-xs tabular text-muted-foreground">
                  {tr.relationship} · {tr.nationality}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="mb-4" title={t("detail.bookings")} bodyClassName="flex flex-col gap-2">
        {data.bookings.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noBookings")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {data.bookings.slice(0, 10).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <Link href={`/admin/bookings/${b.ref}`} className="min-w-0 flex-1 truncate font-sans text-sm font-medium hover:text-primary">
                  {b.ref} · {b.tourTitle[locale === "fa" ? "fa" : "en"]}
                </Link>
                <span className="font-sans text-xs tabular text-muted-foreground">
                  {formatPrice(b.totalCents, { locale, currency: "USD" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("detail.reviews")} bodyClassName="flex flex-col gap-2">
        {data.reviews.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">{t("detail.noReviews")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {data.reviews.slice(0, 5).map((r) => (
              <li key={r.id} className="rounded-lg border border-border px-3 py-2">
                <span className="font-sans text-sm font-medium">{r.title}</span>
                <span className="ml-2 font-sans text-xs tabular text-muted-foreground">{r.rating}★</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {editing ? (
        <CustomerEditDialog
          customer={c}
          onClose={() => setEditing(false)}
          onSaved={() => query.reload()}
        />
      ) : null}
    </>
  );
}
