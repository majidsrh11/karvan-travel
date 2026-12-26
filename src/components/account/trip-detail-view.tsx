"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle,
  CreditCard,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import {
  calculateRefund,
  fareAdjustment,
  passportStatus,
  totalPartySize,
} from "@/lib/account/logic";
import { QrCode } from "@/components/checkout/qr-code";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/card";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  Panel,
  PillTabs,
  Select,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";
import type { AccountDocument, MessageThread } from "@/lib/schemas/account";
import type { Booking, Departure, Extra, Invoice, Tour, Traveler } from "@/lib/schemas";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const TIMELINE_STEPS: Booking["status"][] = [
  "pending",
  "confirmed",
  "deposit-paid",
  "fully-paid",
  "completed",
];

function downloadText(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

interface TripData {
  booking: Booking | null;
  tour: Tour | null;
  departures: Departure[];
  documents: AccountDocument[];
  threads: MessageThread[];
  extras: Extra[];
  travelers: Traveler[];
  invoices: Invoice[];
}

export function TripDetailView({ reference }: { reference: string }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [tab, setTab] = React.useState("itinerary");
  const [paying, setPaying] = React.useState(false);
  const [payMessage, setPayMessage] = React.useState<string | null>(null);
  const [requestedAddons, setRequestedAddons] = React.useState<string[]>([]);
  const [newDepartureId, setNewDepartureId] = React.useState("");
  const [changing, setChanging] = React.useState(false);
  const [changeMessage, setChangeMessage] = React.useState<{
    key: "changedEven" | "changedExtra" | "changedLower" | "changedRefund" | "changeError";
    amountCents: number;
  } | null>(null);
  const [cancelReason, setCancelReason] = React.useState("change");
  const [cancelling, setCancelling] = React.useState(false);
  const [cancelMessage, setCancelMessage] = React.useState<string | null>(null);

  const query = useAccountQuery<TripData | null>(async () => {
    if (!hydrated) return null;
    const booking = await api.bookings.byRef(reference);
    if (!booking) {
      return { booking: null, tour: null, departures: [], documents: [], threads: [], extras: [], travelers: [], invoices: [] };
    }
    const [tour, departures, documents, threads, extras, travelers, invoices] = await Promise.all([
      api.tours.byId(booking.tourId),
      api.tours.departures(booking.tourId),
      api.documents.list(ACCOUNT_CUSTOMER_ID),
      api.messages.threads(ACCOUNT_CUSTOMER_ID),
      api.extras.list(),
      api.accountTravelers.list(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.invoices(ACCOUNT_CUSTOMER_ID),
    ]);
    return { booking, tour, departures, documents, threads, extras, travelers, invoices };
  }, [hydrated, reference]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { booking, tour, departures, documents, threads, extras, travelers, invoices } = query.data;
  if (!booking || !tour) {
    return (
      <EmptyState
        title={t("trips.notFoundTitle")}
        lede={t("trips.notFoundLede")}
        action={
          <Link
            href="/account/trips"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t("trips.backToTrips")}
          </Link>
        }
      />
    );
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  const departure = departures.find((item) => item.id === booking.departureId) ?? null;
  const unitPrice = departure?.priceCents ?? tour.basePriceCents;
  const departureISO = departure?.startDate ?? todayISO;
  const party = totalPartySize(booking);
  const balanceDueCents = Math.max(0, booking.totalCents - booking.paidCents);
  const timelineIndex = TIMELINE_STEPS.indexOf(booking.status);
  const thread = threads.find((item) => item.bookingId === booking.id) ?? threads[0] ?? null;
  const bookingInvoices = invoices.filter((invoice) => invoice.bookingId === booking.id);

  async function payBalance() {
    if (!booking || balanceDueCents <= 0) return;
    setPaying(true);
    setPayMessage(null);
    try {
      await api.bookings.payBalance(booking.id, balanceDueCents);
      setPayMessage(t("trips.paidFullToast"));
      query.reload();
    } finally {
      setPaying(false);
    }
  }

  const cancelReasonLabel =
    cancelReason === "medical"
      ? t("trips.manage.reasonMedical")
      : cancelReason === "other"
        ? t("trips.manage.reasonOther")
        : t("trips.manage.reasonChange");

  async function cancelBooking() {
    if (!booking) return;
    setCancelling(true);
    try {
      await api.bookings.cancel(booking.id, { reason: cancelReasonLabel });
      const refundNow = calculateRefund(booking.paidCents, departureISO, todayISO);
      setCancelMessage(
        refundNow.refundCents > 0
          ? t("trips.manage.cancelledWithRefund", {
              amount: formatPrice(refundNow.refundCents, { locale }),
            })
          : t("trips.manage.cancelled"),
      );
      query.reload();
    } finally {
      setCancelling(false);
    }
  }

  const refund = calculateRefund(booking.paidCents, departureISO, todayISO);
  const otherDepartures = departures.filter(
    (item) => item.id !== booking.departureId && item.status !== "sold-out",
  );
  const selectedDeparture = otherDepartures.find((item) => item.id === newDepartureId) ?? otherDepartures[0] ?? null;
  const newUnit = selectedDeparture?.priceCents ?? tour.basePriceCents;
  const diff = {
    currentTotalCents: booking.totalCents,
    ...fareAdjustment(booking.totalCents, unitPrice, newUnit, party),
  };

  async function changeBooking() {
    if (!booking || !selectedDeparture || changing) return;
    setChanging(true);
    setChangeMessage(null);
    try {
      const updated = await api.bookings.changeDeparture(booking.id, selectedDeparture.id);
      const difference = updated.totalCents - booking.totalCents;
      const overpaid = Math.max(0, booking.paidCents - updated.totalCents);
      if (difference > 0) {
        setChangeMessage({ key: "changedExtra", amountCents: difference });
      } else if (difference < 0 && overpaid > 0) {
        setChangeMessage({ key: "changedRefund", amountCents: overpaid });
      } else if (difference < 0) {
        setChangeMessage({ key: "changedLower", amountCents: -difference });
      } else {
        setChangeMessage({ key: "changedEven", amountCents: 0 });
      }
      setNewDepartureId("");
      query.reload();
    } catch {
      setChangeMessage({ key: "changeError", amountCents: 0 });
    } finally {
      setChanging(false);
    }
  }

  const tabs = [
    { id: "itinerary", label: t("trips.tabs.itinerary") },
    { id: "documents", label: t("trips.tabs.documents") },
    { id: "travelers", label: t("trips.tabs.travelers") },
    { id: "payments", label: t("trips.tabs.payments") },
    { id: "addons", label: t("trips.tabs.addons") },
    { id: "messages", label: t("trips.tabs.messages") },
    { id: "manage", label: t("trips.tabs.manage") },
  ];

  return (
    <div>
      <Link
        href="/account/trips"
        className="mb-4 inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        {t("trips.backToTrips")}
      </Link>

      {/* Boarding pass header */}
      <section className="overflow-hidden rounded-[var(--radius-media)] border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
          <div className="min-w-0">
            <p className="text-overline text-muted-foreground">{t("trips.boardingPass")}</p>
            <h1 className="mt-1 font-display text-2xl leading-tight sm:text-3xl">
              {fa ? tour.title.fa : tour.title.en}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-night px-2 py-1 font-mono text-sm tracking-wide text-night-foreground" dir="ltr">
                {booking.ref}
              </span>
              <StatusPill status={booking.status} />
              <span className="font-sans text-xs text-muted-foreground">
                {fa ? tour.startCity.fa : tour.startCity.en} → {fa ? tour.endCity.fa : tour.endCity.en}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 font-sans text-sm sm:grid-cols-4">
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("overview.departure")}</dt>
                <dd className="inline-flex items-center gap-1.5 font-semibold">
                  <Calendar className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {departure ? formatDate(departure.startDate, locale) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("common.travelers")}</dt>
                <dd className="inline-flex items-center gap-1.5 font-semibold">
                  <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {formatNumber(party, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("common.total")}</dt>
                <dd className="font-semibold tabular">{formatPrice(booking.totalCents, { locale })}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("common.balance")}</dt>
                <dd className="font-semibold tabular">{formatPrice(balanceDueCents, { locale })}</dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-col items-center gap-1 justify-self-start sm:justify-self-end">
            <QrCode value={booking.ref} label={t("trips.boardingPass")} size={112} />
            <span className="font-sans text-[10px] text-muted-foreground">{t("trips.boardingPass")}</span>
          </div>
        </div>

        <div className="border-t border-border bg-muted/30 px-5 py-4 sm:px-6">
          <p className="text-overline text-muted-foreground">{t("trips.timeline")}</p>
          <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2">
            {TIMELINE_STEPS.map((step, index) => {
              const reached = booking.status !== "cancelled" && index <= timelineIndex;
              return (
                <li key={step} className="flex items-center gap-2">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full border ${
                      reached ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {reached ? <Check className="size-3.5" aria-hidden="true" /> : <span className="font-sans text-[10px]">{index + 1}</span>}
                  </span>
                  <span className={`font-sans text-xs ${reached ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                    {t(`status.${step}` as never)}
                  </span>
                  {index < TIMELINE_STEPS.length - 1 ? (
                    <span className="hidden h-px w-6 bg-border sm:block" aria-hidden="true" />
                  ) : null}
                </li>
              );
            })}
            {booking.status === "cancelled" ? (
              <li className="ms-2">
                <StatusPill status="cancelled" />
              </li>
            ) : null}
          </ol>
        </div>
      </section>

      {booking.status === "completed" ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-accent/40 bg-accent/10 p-4">
          <div>
            <p className="font-display text-lg">{t("trips.reviewPrompt")}</p>
            <p className="font-sans text-sm text-muted-foreground">{t("trips.reviewPromptLede")}</p>
          </div>
          <Link
            href="/account/reviews"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
          >
            {t("trips.reviewCta")}
          </Link>
        </div>
      ) : null}

      <div className="mt-5">
        <PillTabs tabs={tabs} active={tab} onChange={setTab} ariaLabel={t("trips.tabs.itinerary")} />
      </div>

      <div className="mt-4">
        {tab === "itinerary" ? (
          <Panel>
            {tour.itinerary.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("trips.noItinerary")}</p>
            ) : (
              <ol className="flex flex-col gap-5">
                {tour.itinerary.map((day) => {
                  const dayDate = departure
                    ? new Date(Date.parse(`${departure.startDate}T00:00:00Z`) + (day.day - 1) * 86_400_000)
                        .toISOString()
                        .slice(0, 10)
                    : null;
                  return (
                    <li key={day.day} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft font-sans text-xs font-semibold text-primary tabular">
                          {formatNumber(day.day, locale)}
                        </span>
                        <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-lg leading-tight">
                            {t("trips.day", { day: formatNumber(day.day, locale) })} ·{" "}
                            {fa ? day.title.fa : day.title.en}
                          </h3>
                          {dayDate ? (
                            <button
                              type="button"
                              onClick={() =>
                                downloadText(
                                  `${booking.ref}-day-${day.day}.ics`,
                                  [
                                    "BEGIN:VCALENDAR",
                                    "VERSION:2.0",
                                    "BEGIN:VEVENT",
                                    `UID:${booking.ref}-day-${day.day}@karvan.travel`,
                                    `DTSTART;VALUE=DATE:${dayDate.replace(/-/gu, "")}`,
                                    `SUMMARY:${fa ? day.title.fa : day.title.en}`,
                                    `DESCRIPTION:${fa ? tour.title.fa : tour.title.en}`,
                                    "END:VEVENT",
                                    "END:VCALENDAR",
                                  ].join("\r\n"),
                                  "text/calendar",
                                )
                              }
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                            >
                              <Calendar className="size-3.5" aria-hidden="true" />
                              {t("trips.addToCalendar")}
                            </button>
                          ) : null}
                        </div>
                        <p className="mt-1 font-sans text-sm text-muted-foreground">
                          {fa ? day.description.fa : day.description.en}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 font-sans text-xs text-muted-foreground">
                          {day.stops.map((stop) => (
                            <span key={stop.name.en} className="rounded-full bg-muted px-2 py-0.5">
                              {fa ? stop.name.fa : stop.name.en}
                            </span>
                          ))}
                          {day.meals.length > 0 ? (
                            <span>
                              {t("trips.meals")}: {day.meals.join(" · ")}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        ) : null}

        {tab === "documents" ? (
          <Panel title={t("travelers.docsTitle")} subtitle={t("travelers.docsSubtitle")}>
            {documents.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("travelers.docsEmpty")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <FileText className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-sm font-semibold">{doc.title}</p>
                      <p className="font-sans text-xs text-muted-foreground">
                        {doc.fileName}
                        {doc.expiresAt ? ` · ${t("common.expiry")} ${formatDate(doc.expiresAt, locale)}` : ""}
                      </p>
                    </div>
                    <span className="font-sans text-[11px] text-muted-foreground">
                      {doc.offlineReady ? t("travelers.docOffline") : t("travelers.docOnline")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadText(doc.fileName, `${doc.title}\n${doc.fileName}\n${doc.expiresAt ?? ""}`)
                      }
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      {t("trips.download")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : null}

        {tab === "travelers" ? (
          <Panel
            title={t("travelers.profilesTitle")}
            subtitle={t("travelers.profilesSubtitle")}
            action={
              <Link
                href="/account/travelers"
                className="inline-flex min-h-9 items-center rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
              >
                {t("travelers.editTraveler")}
              </Link>
            }
          >
            <ul className="flex flex-col divide-y divide-border">
              {travelers.map((traveler) => {
                const status = passportStatus(traveler.passportExpiry, todayISO);
                return (
                  <li key={traveler.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="font-sans text-sm font-semibold">
                        {traveler.firstName} {traveler.lastName}
                      </p>
                      <p className="font-sans text-xs text-muted-foreground">
                        {t(`travelers.rel${traveler.relationship.charAt(0).toUpperCase()}${traveler.relationship.slice(1)}` as never)} ·{" "}
                        {t("travelers.passportMasked")} {traveler.passportLast4}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs text-muted-foreground">
                        {t("travelers.passportExpiry")} {formatDate(traveler.passportExpiry, locale)}
                      </span>
                      <StatusPill
                        status={status}
                        label={status === "ok" ? t("travelers.expiryOk") : status === "expiring" ? t("travelers.expiryWarn") : t("travelers.expiryExpired")}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        ) : null}

        {tab === "payments" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel title={t("trips.tabs.payments")}>
              <dl className="flex flex-col gap-3 font-sans text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{t("trips.depositPaid")}</dt>
                  <dd className="tabular font-semibold">{formatPrice(booking.paidCents, { locale })}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{t("trips.balanceDue")}</dt>
                  <dd className="tabular font-semibold">{formatPrice(balanceDueCents, { locale })}</dd>
                </div>
              </dl>
              {balanceDueCents > 0 && booking.status !== "cancelled" ? (
                <div className="mt-4">
                  <Button onClick={payBalance} loading={paying} disabled={paying}>
                    <CreditCard className="size-4" aria-hidden="true" />
                    {paying ? t("trips.paying") : t("trips.payNow")}
                  </Button>
                </div>
              ) : (
                <p className="mt-4 inline-flex items-center gap-1.5 font-sans text-sm text-success">
                  <CheckCircle className="size-4" aria-hidden="true" />
                  {t("trips.paidFull")}
                </p>
              )}
              {payMessage ? (
                <p role="status" className="mt-3 font-sans text-sm text-success">
                  {payMessage}
                </p>
              ) : null}
            </Panel>
            <Panel title={t("trips.receipts")}>
              {bookingInvoices.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("trips.noReceipts")}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {bookingInvoices.map((invoice) => (
                    <li key={invoice.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div>
                        <p className="font-mono text-sm">{invoice.number}</p>
                        <p className="font-sans text-xs text-muted-foreground">
                          {formatDate(invoice.dueDate, locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-sm tabular">{formatPrice(invoice.amountCents, { locale })}</span>
                        <StatusPill status={invoice.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        ) : null}

        {tab === "addons" ? (
          <Panel title={t("trips.addonAvailable")}>
            {extras.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("trips.addonNone")}</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {extras.slice(0, 6).map((extra) => {
                  const inBooking = booking.extraIds?.includes(extra.id) ?? false;
                  const requested = requestedAddons.includes(extra.id);
                  return (
                    <li key={extra.id} className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-border p-3">
                      <div className="min-w-0">
                        <p className="font-sans text-sm font-semibold">{fa ? extra.name.fa : extra.name.en}</p>
                        <p className="mt-0.5 line-clamp-2 font-sans text-xs text-muted-foreground">
                          {fa ? extra.description.fa : extra.description.en}
                        </p>
                        <p className="mt-1 font-sans text-xs font-semibold tabular">
                          {formatPrice(extra.priceCents, { locale })} · {t("common.perPerson")}
                        </p>
                      </div>
                      {inBooking ? (
                        <StatusPill status="confirmed" label={t("trips.addonAlready")} />
                      ) : requested ? (
                        <StatusPill status="signed-up" label={t("trips.addonRequested")} />
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRequestedAddons((prev) => [...prev, extra.id])}
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          {t("common.add")}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        ) : null}

        {tab === "messages" ? (
          <Panel title={t("messages.coordinator")}>
            {!thread ? (
              <p className="font-sans text-sm text-muted-foreground">{t("trips.noThread")}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-sans text-sm font-semibold">{thread.subject}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {thread.coordinatorName} · <StatusPill status={thread.status} />
                    </p>
                  </div>
                  <Link
                    href={`/account/messages/${thread.slug}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    {t("trips.openThread")}
                  </Link>
                </div>
                <ul className="mt-4 flex flex-col gap-3">
                  {thread.messages.slice(-2).map((message) => (
                    <li
                      key={message.id}
                      className={`max-w-[90%] rounded-[var(--radius-control)] px-3.5 py-2.5 font-sans text-sm ${
                        message.author === "customer"
                          ? "ms-auto bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-[10px] font-semibold opacity-75">
                        {message.author === "customer" ? t("messages.you") : thread.coordinatorName}
                      </p>
                      <p className="mt-0.5">{message.body}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        ) : null}

        {tab === "manage" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Date change */}
            <Panel title={t("trips.manage.dateTitle")} subtitle={t("trips.manage.dateSubtitle")}>
              {otherDepartures.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("trips.manage.noDate")}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
                    {t("trips.manage.newDate")}
                    <Select
                      value={selectedDeparture?.id ?? ""}
                      onChange={(value) => {
                        setNewDepartureId(value);
                        setChangeMessage(null);
                      }}
                      options={otherDepartures.map((dep) => ({
                        value: dep.id,
                        label: `${formatDate(dep.startDate, locale)} — ${formatPrice(dep.priceCents ?? tour.basePriceCents, { locale })}`,
                      }))}
                    />
                  </label>
                  <dl className="rounded-[var(--radius-control)] bg-muted/50 p-3 font-sans text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">{t("trips.manage.currentDate")}</dt>
                      <dd className="tabular">{formatPrice(diff.currentTotalCents, { locale })}</dd>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <dt className="text-muted-foreground">{t("trips.manage.newDate")}</dt>
                      <dd className="tabular">{formatPrice(diff.newTotalCents, { locale })}</dd>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex items-center justify-between font-semibold">
                      <dt>{t("trips.manage.fareDiff")}</dt>
                      <dd className="tabular">
                        {diff.differenceCents === 0
                          ? formatPrice(0, { locale })
                          : `${diff.differenceCents > 0 ? "+" : "−"}${formatPrice(Math.abs(diff.differenceCents), { locale })}`}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="outline"
                      onClick={() => void changeBooking()}
                      loading={changing}
                      disabled={
                        changing ||
                        !selectedDeparture ||
                        booking.status === "cancelled" ||
                        booking.status === "completed"
                      }
                    >
                      <Calendar className="size-4" aria-hidden="true" />
                      {changing ? t("trips.manage.changing") : t("trips.manage.requestChange")}
                    </Button>
                    {changeMessage ? (
                      <p
                        role="status"
                        className={`font-sans text-xs ${changeMessage.key === "changeError" ? "text-destructive" : "text-success"}`}
                      >
                        {t(`trips.manage.${changeMessage.key}`, {
                          amount: formatPrice(changeMessage.amountCents, { locale }),
                        })}
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </Panel>

            {/* Cancel flow */}
            <Panel title={t("trips.manage.cancelTitle")} subtitle={t("trips.manage.cancelSubtitle")}>
              {booking.status === "cancelled" || cancelMessage ? (
                <p role="status" className="font-sans text-sm text-muted-foreground">
                  {cancelMessage ?? t("trips.manage.cancelled")}
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
                    {t("trips.manage.cancelReason")}
                    <Select
                      value={cancelReason}
                      onChange={setCancelReason}
                      options={[
                        { value: "change", label: t("trips.manage.reasonChange") },
                        { value: "medical", label: t("trips.manage.reasonMedical") },
                        { value: "other", label: t("trips.manage.reasonOther") },
                      ]}
                    />
                  </label>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/40 p-3 font-sans text-sm">
                    <p className="font-semibold">{t("trips.manage.refundTitle")}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("trips.manage.refundTier", {
                        days: formatNumber(refund.daysUntilDeparture, locale),
                        percent: formatNumber(refund.percent, locale),
                      })}
                    </p>
                    <dl className="mt-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <dt className="text-muted-foreground">{t("trips.manage.refundAmount")}</dt>
                        <dd className="font-semibold tabular text-success">{formatPrice(refund.refundCents, { locale })}</dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-muted-foreground">{t("trips.manage.feeAmount")}</dt>
                        <dd className="tabular">{formatPrice(refund.feeCents, { locale })}</dd>
                      </div>
                    </dl>
                  </div>
                  <Button variant="destructive" onClick={cancelBooking} loading={cancelling} disabled={cancelling}>
                    {t("trips.manage.cancelButton")}
                  </Button>
                  <p className="font-sans text-[11px] text-muted-foreground">{t("trips.manage.policyNote")}</p>
                </div>
              )}
            </Panel>
          </div>
        ) : null}
      </div>

    </div>
  );
}
