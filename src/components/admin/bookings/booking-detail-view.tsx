"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice, formatRelative } from "@/lib/format";
import type { AdminBookingDetail } from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, StatusPill, useAdminQuery } from "../ui";
import { CustomerEditDialog } from "../customers/customer-edit-dialog";
import { money } from "./shared";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type TabKey = "overview" | "travelers" | "payments" | "activity";
const TABS: TabKey[] = ["overview", "travelers", "payments", "activity"];

export function BookingDetailView() {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const params = useParams<{ ref: string }>();
  const ref = typeof params?.ref === "string" ? decodeURIComponent(params.ref) : "";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [tab, setTab] = React.useState<TabKey>("overview");
  const [editCustomer, setEditCustomer] = React.useState(false);

  const query = useAdminQuery<AdminBookingDetail | null>(async () => {
    if (!hydrated || !ref) return null;
    return api.admin.bookings.byRef(ref);
  }, [hydrated, ref]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;

  const detail = query.data;
  if (!detail) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title={t("notFound")} lede={t("notFoundLede")} />
        <p className="mt-4 text-center">
          <Link href="/admin/bookings" className="font-sans text-sm text-primary hover:underline">
            {t("actions.back")}
          </Link>
        </p>
      </div>
    );
  }

  const row = detail.row;
  const title = detail.tour.title[locale === "fa" ? "fa" : "en"];

  return (
    <>
      <PageHeader
        title={row.ref}
        lede={`${row.customerName} · ${title}`}
        action={
          <>
            <StatusPill kind="booking" status={row.status} />
            <Link
              href={`/admin/bookings/${row.ref}/edit`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {t("actions.edit")}
            </Link>
            <Link
              href="/admin/bookings"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              {t("actions.back")}
            </Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { key: "total", value: money(row.totalCents, locale) },
          { key: "paid", value: money(row.paidCents, locale) },
          {
            key: "balance",
            value: money(row.balanceCents, locale),
            tone: row.balanceCents > 0 ? "text-warning" : undefined,
          },
          {
            key: "departure",
            value: detail.departure
              ? formatDate(detail.departure.startDate, locale)
              : t("columns.noDeparture"),
          },
        ].map((item) => (
          <div key={item.key} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`detail.${item.key}`)}
            </p>
            <p className={cn("mt-1 font-display text-xl tabular", item.tone)}>{item.value}</p>
          </div>
        ))}
      </div>

      <div
        role="tablist"
        aria-label={t("detail.tabsLabel")}
        className="mb-3 flex flex-wrap gap-1 rounded-full bg-muted p-1"
      >
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`panel-${key}`}
            onClick={() => setTab(key)}
            className={cn(
              "min-h-8 rounded-full px-3 font-sans text-xs font-semibold",
              tab === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`detail.tabs.${key}`)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "overview" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel
              title={t("detail.customer")}
              action={
                <button
                  type="button"
                  onClick={() => setEditCustomer(true)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                >
                  <Pencil className="size-3" aria-hidden="true" />
                  {t("detail.editCustomer")}
                </button>
              }
            >
              <dl className="flex flex-col gap-2 font-sans text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.name")}</dt>
                  <dd className="font-medium">{detail.customer.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.email")}</dt>
                  <dd className="truncate">{detail.customer.email}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.phone")}</dt>
                  <dd dir="ltr">{detail.customer.phone}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.country")}</dt>
                  <dd>{detail.customer.country}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.tier")}</dt>
                  <dd>{t(`tier.${detail.customer.tier}`)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.ltv")}</dt>
                  <dd className="tabular">{money(detail.customer.ltvCents, locale)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.since")}</dt>
                  <dd>{formatDate(detail.customer.since.slice(0, 10), locale)}</dd>
                </div>
              </dl>
            </Panel>

            <Panel title={t("detail.trip")}>
              <dl className="flex flex-col gap-2 font-sans text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.tour")}</dt>
                  <dd className="text-end font-medium">{title}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.duration")}</dt>
                  <dd>{t("detail.days", { count: detail.tour.durationDays })}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.departure")}</dt>
                  <dd>
                    {detail.departure
                      ? formatDate(detail.departure.startDate, locale)
                      : t("columns.noDeparture")}
                  </dd>
                </div>
                {detail.departure ? (
                  <>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("detail.guide")}</dt>
                      <dd>{detail.departure.guideName ?? t("detail.noGuide")}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("detail.seats")}</dt>
                      <dd className="tabular">
                        {detail.departure.sold}/{detail.departure.capacity}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("detail.departureStatus")}</dt>
                      <dd>
                        <StatusPill kind="departure" status={detail.departure.status} />
                      </dd>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.party")}</dt>
                  <dd>{t("peek.party", { adults: row.adults, children: row.children, infants: row.infants })}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("detail.channel")}</dt>
                  <dd>{t(`channel.${row.channel}`)}</dd>
                </div>
                {row.couponCode ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{t("detail.coupon")}</dt>
                    <dd className="font-mono text-xs">{row.couponCode}</dd>
                  </div>
                ) : null}
              </dl>
            </Panel>

            <Panel title={t("detail.notes")}>
              {row.notes ? (
                <p className="whitespace-pre-wrap font-sans text-sm">{row.notes}</p>
              ) : (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.noNotes")}</p>
              )}
            </Panel>

            <Panel title={t("detail.attachments")}>
              {row.attachments.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.noAttachments")}</p>
              ) : (
                <ul className="flex flex-col gap-1.5 font-sans text-sm">
                  {row.attachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border px-2.5 py-1.5"
                    >
                      <span className="min-w-0 truncate">{attachment.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular">
                        {attachment.sizeKb} KB
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title={t("detail.extras")} className="lg:col-span-2">
              {detail.extras.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.extrasEmpty")}</p>
              ) : (
                <ul className="flex flex-col gap-2 font-sans text-sm">
                  {detail.extras.map((extra) => (
                    <li key={extra.id} className="flex items-center justify-between gap-3">
                      <span>{extra.name[locale === "fa" ? "fa" : "en"]}</span>
                      <span className="tabular text-muted-foreground">{money(extra.priceCents, locale)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        ) : null}

        {tab === "travelers" ? (
          <Panel title={t("detail.travelers")}>
            {detail.travelers.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("detail.travelersEmpty")}</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {detail.travelers.map((traveler) => (
                  <li key={traveler.id} className="rounded-[var(--radius-card)] border border-border p-3">
                    <p className="font-sans text-sm font-medium">
                      {traveler.firstName} {traveler.lastName}
                    </p>
                    <p className="font-sans text-[11px] text-muted-foreground">
                      {t(`detail.relationship.${traveler.relationship}`)} · {traveler.nationality}
                    </p>
                    <dl className="mt-2 flex flex-col gap-1 font-sans text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">{t("detail.passport")}</dt>
                        <dd className="font-mono">•••• {traveler.passportLast4}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">{t("detail.passportExpiry")}</dt>
                        <dd>{formatDate(traveler.passportExpiry, locale, { style: "short" })}</dd>
                      </div>
                      {traveler.dietary ? (
                        <div className="flex justify-between gap-2">
                          <dt className="text-muted-foreground">{t("detail.dietary")}</dt>
                          <dd>{traveler.dietary}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : null}

        {tab === "payments" ? (
          <div className="flex flex-col gap-4">
            <Panel title={t("detail.payments")}>
              {detail.payments.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.paymentsEmpty")}</p>
              ) : (
                <div className="relative overflow-x-auto">
                  <table className="w-full font-sans text-sm">
                    <thead>
                      <tr className="border-b border-border text-start text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th scope="col" className="px-2 py-2 text-start">{t("detail.paymentDate")}</th>
                        <th scope="col" className="px-2 py-2 text-start">{t("detail.paymentMethod")}</th>
                        <th scope="col" className="px-2 py-2 text-start">{t("detail.paymentStatus")}</th>
                        <th scope="col" className="px-2 py-2 text-end">{t("detail.amount")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.payments.map((payment) => (
                        <tr key={payment.id} className="border-b border-border/60 last:border-0">
                          <td className="whitespace-nowrap px-2 py-2 text-xs">
                            {formatDate(payment.createdAt.slice(0, 10), locale, { style: "short" })}
                          </td>
                          <td className="px-2 py-2 text-xs">{t(`paymentMethod.${payment.method}`)}</td>
                          <td className="px-2 py-2 text-xs">{t(`paymentStatus.${payment.status}`)}</td>
                          <td className="whitespace-nowrap px-2 py-2 text-end tabular">
                            {money(payment.amountCents, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title={t("detail.refunds")}>
              {detail.refunds.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.refundsEmpty")}</p>
              ) : (
                <ul className="flex flex-col gap-2 font-sans text-sm">
                  {detail.refunds.map((refund) => (
                    <li key={refund.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {refund.reason} · {formatDate(refund.createdAt.slice(0, 10), locale, { style: "short" })}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular">{money(refund.amountCents, locale)}</span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                          {t(`refundStatus.${refund.status}`)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title={t("detail.invoices")}>
              {detail.invoices.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("detail.invoicesEmpty")}</p>
              ) : (
                <ul className="flex flex-col gap-2 font-sans text-sm">
                  {detail.invoices.map((invoice) => (
                    <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs">{invoice.number}</span>
                      <span className="flex items-center gap-2">
                        <span className="tabular">{money(invoice.amountCents, locale)}</span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                          {t(`invoiceStatus.${invoice.status}`)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        ) : null}

        {tab === "activity" ? (
          <Panel title={t("detail.activity")}>
            {detail.timeline.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("detail.activityEmpty")}</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {detail.timeline.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3">
                    <span
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-sans text-sm">
                        {t(`detail.kinds.${entry.kind}`)}
                        {entry.amountCents !== null ? (
                          <span className="ms-1.5 tabular text-muted-foreground">
                            {formatPrice(entry.amountCents, { locale, currency: "USD" })}
                          </span>
                        ) : null}
                      </p>
                      <p className="font-sans text-[11px] text-muted-foreground">
                        {formatDate(entry.at.slice(0, 10), locale, { style: "short" })} ·{" "}
                        {formatRelative(entry.at, locale)}
                        {entry.detail ? ` · ${entry.detail}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        ) : null}
      </div>

      {editCustomer ? (
        <CustomerEditDialog
          customer={{
            id: detail.customer.id,
            firstName: detail.customer.name.split(" ")[0] ?? "",
            lastName: detail.customer.name.split(" ").slice(1).join(" "),
            email: detail.customer.email,
            phone: detail.customer.phone,
            country: detail.customer.country,
            tier: detail.customer.tier,
            marketingOptIn: false,
          }}
          onClose={() => setEditCustomer(false)}
          onSaved={() => query.reload()}
        />
      ) : null}
    </>
  );
}
