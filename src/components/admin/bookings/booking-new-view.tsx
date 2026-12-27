"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import { BOOKING_STATUS_ORDER } from "@/lib/mock/booking-status";
import type { PaymentMethod, BookingStatus } from "@/lib/schemas";
import type {
  AdminBookingChannel,
  AdminBookingCreateInput,
  AdminBookingOptions,
} from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import { ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const CHANNELS: AdminBookingChannel[] = ["direct", "organic", "paid", "agent", "referral"];
const PAYMENT_METHODS: PaymentMethod[] = [
  "card",
  "paypal",
  "apple-pay",
  "google-pay",
  "bank-transfer",
  "usdt",
];
const STEPS = ["tour", "customer", "party", "review"] as const;

function centsToInput(cents: number): string {
  return String(Math.round(cents) / 100);
}

function inputToCents(value: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function BookingNewView() {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<AdminBookingOptions | null>(async () => {
    if (!hydrated) return null;
    return api.admin.bookings.options();
  }, [hydrated]);

  const [step, setStep] = React.useState(0);
  const [tourId, setTourId] = React.useState("");
  const [departureId, setDepartureId] = React.useState<string | null>(null);
  const [customerId, setCustomerId] = React.useState("");
  const [customerQuery, setCustomerQuery] = React.useState("");
  const [tourQuery, setTourQuery] = React.useState("");
  const [adults, setAdults] = React.useState(2);
  const [children, setChildren] = React.useState(0);
  const [infants, setInfants] = React.useState(0);
  const [totalInput, setTotalInput] = React.useState("0");
  const [paidInput, setPaidInput] = React.useState("0");
  const [priceTouched, setPriceTouched] = React.useState(false);
  const [status, setStatus] = React.useState<BookingStatus>("pending");
  const [channel, setChannel] = React.useState<AdminBookingChannel>("direct");
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("card");
  const [couponCode, setCouponCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const options = query.data;
  const tour = options.tours.find((item) => item.id === tourId) ?? null;
  const departures = tour
    ? tour.departures.filter((departure) => departure.startDate >= options.today)
    : [];
  const departure = departures.find((item) => item.id === departureId) ?? null;
  const customer = options.customers.find((item) => item.id === customerId) ?? null;

  function suggestedTotal(
    nextTour: typeof tour,
    nextDeparture: typeof departure,
    nextAdults: number,
    nextChildren: number,
    nextInfants: number,
  ): number {
    if (!nextTour) return 0;
    const unit = nextDeparture?.priceCents ?? nextTour.basePriceCents;
    return Math.round(
      nextAdults * unit +
        (nextChildren * unit * nextTour.childPercent) / 100 +
        (nextInfants * unit * nextTour.infantPercent) / 100,
    );
  }

  function applySuggestion(
    nextTour: typeof tour,
    nextDeparture: typeof departure,
    nextAdults: number,
    nextChildren: number,
    nextInfants: number,
  ) {
    if (priceTouched) return;
    setTotalInput(centsToInput(suggestedTotal(nextTour, nextDeparture, nextAdults, nextChildren, nextInfants)));
  }

  function chooseTour(nextId: string) {
    const nextTour = options.tours.find((item) => item.id === nextId) ?? null;
    setTourId(nextId);
    setDepartureId(null);
    applySuggestion(nextTour, null, adults, children, infants);
  }

  function chooseDeparture(nextId: string | null) {
    const nextDeparture = nextId ? departures.find((item) => item.id === nextId) ?? null : null;
    setDepartureId(nextId);
    applySuggestion(tour, nextDeparture, adults, children, infants);
  }

  function changePax(next: { adults?: number; children?: number; infants?: number }) {
    const nextAdults = next.adults ?? adults;
    const nextChildren = next.children ?? children;
    const nextInfants = next.infants ?? infants;
    setAdults(nextAdults);
    setChildren(nextChildren);
    setInfants(nextInfants);
    applySuggestion(tour, departure, nextAdults, nextChildren, nextInfants);
  }

  function goNext() {
    const key = STEPS[step]!;
    if (key === "tour" && !tour) {
      setError("tour");
      return;
    }
    if (key === "customer" && !customer) {
      setError("customer");
      return;
    }
    if (key === "party") {
      const totalCents = inputToCents(totalInput);
      const paidCents = inputToCents(paidInput);
      if (adults < 1) {
        setError("adults");
        return;
      }
      if (paidCents > totalCents) {
        setError("paid");
        return;
      }
    }
    setError(null);
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  async function submit() {
    if (!tour || !customer || submitting) return;
    const totalCents = inputToCents(totalInput);
    const paidCents = inputToCents(paidInput);
    const input: AdminBookingCreateInput = {
      tourId: tour.id,
      departureId,
      customerId: customer.id,
      adults,
      children,
      infants,
      totalCents,
      paidCents,
      status,
      channel,
      paymentMethod,
      couponCode: couponCode.trim() || null,
    };
    setSubmitting(true);
    setFailed(false);
    try {
      const row = await api.admin.bookings.create(input);
      router.push(`/admin/bookings/${row.ref}`);
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  }

  const filteredTours = options.tours.filter((item) => {
    const needle = tourQuery.trim().toLowerCase();
    if (!needle) return true;
    return (
      item.title.en.toLowerCase().includes(needle) || item.title.fa.includes(tourQuery.trim())
    );
  });

  const filteredCustomers = options.customers.filter((item) => {
    const needle = customerQuery.trim().toLowerCase();
    if (!needle) return true;
    return (
      item.name.toLowerCase().includes(needle) ||
      item.email.toLowerCase().includes(needle) ||
      item.tier.includes(needle)
    );
  });

  const activeStep = STEPS[step]!;
  const totalCents = inputToCents(totalInput);
  const paidCents = inputToCents(paidInput);

  return (
    <>
      <PageHeader
        title={t("wizard.title")}
        lede={t("wizard.lede")}
        action={
          <Link
            href="/admin/bookings"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("actions.back")}
          </Link>
        }
      />

      <ol className="mb-4 flex flex-wrap items-center gap-2" aria-label={t("wizard.stepsLabel")}>
        {STEPS.map((key, index) => (
          <li key={key} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (index < step) setStep(index);
              }}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-sans text-xs font-semibold",
                index === step
                  ? "bg-primary text-primary-foreground"
                  : index < step
                    ? "bg-primary-soft text-primary"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {index < step ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <span className="tabular">{index + 1}</span>
              )}
              {t(`wizard.steps.${key}`)}
            </button>
            {index < STEPS.length - 1 ? (
              <span className="h-px w-4 bg-border" aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>

      <Panel bodyClassName="flex flex-col gap-4">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {t("wizard.stepOf", { current: step + 1, total: STEPS.length })}
        </p>

        {activeStep === "tour" ? (
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-sans text-sm font-semibold">{t("wizard.selectTour")}</legend>
              <input
                type="search"
                value={tourQuery}
                onChange={(event) => setTourQuery(event.target.value)}
                placeholder={t("wizard.searchTourPlaceholder")}
                aria-label={t("wizard.searchTour")}
                className="min-h-9 max-w-md rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
              {filteredTours.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">{t("wizard.noTour")}</p>
              ) : null}
              <div className="grid max-h-96 grid-cols-1 gap-2 overflow-y-auto pe-1 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTours.map((item) => (
                  <label
                    key={item.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-[var(--radius-card)] border p-3",
                      tourId === item.id ? "border-primary bg-primary-soft/30" : "border-border hover:bg-muted/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="wizard-tour"
                      value={item.id}
                      checked={tourId === item.id}
                      onChange={() => chooseTour(item.id)}
                      className="mt-1 accent-[var(--primary)]"
                    />
                    <span className="min-w-0">
                      <span className="block font-sans text-sm font-medium">
                        {item.title[locale === "fa" ? "fa" : "en"]}
                      </span>
                      <span className="block font-sans text-[11px] text-muted-foreground">
                        {t("wizard.tourMeta", {
                          days: item.durationDays,
                          price: formatPrice(item.basePriceCents, { locale, currency: "USD" }),
                        })}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {tour ? (
              <label className="flex max-w-md flex-col gap-1">
                <span className="font-sans text-sm font-semibold">{t("wizard.selectDeparture")}</span>
                <select
                  value={departureId ?? ""}
                  onChange={(event) => chooseDeparture(event.target.value || null)}
                  className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                >
                  <option value="">{t("wizard.noDeparture")}</option>
                  {departures.map((item) => (
                    <option key={item.id} value={item.id}>
                      {formatDate(item.startDate, locale)} · {t("calendar.seats", { sold: item.sold, capacity: item.capacity })}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
        ) : null}

        {activeStep === "customer" ? (
          <div className="flex flex-col gap-3">
            <label className="flex max-w-md flex-col gap-1">
              <span className="font-sans text-sm font-semibold">{t("wizard.searchCustomer")}</span>
              <input
                type="search"
                value={customerQuery}
                onChange={(event) => setCustomerQuery(event.target.value)}
                placeholder={t("wizard.searchCustomerPlaceholder")}
                className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-sans text-sm font-semibold">{t("wizard.selectCustomer")}</legend>
              <div className="relative max-h-80 overflow-y-auto pe-1">
                {filteredCustomers.length === 0 ? (
                  <p className="font-sans text-sm text-muted-foreground">{t("wizard.noCustomer")}</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {filteredCustomers.slice(0, 40).map((item) => (
                      <label
                        key={item.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-2 rounded-[var(--radius-card)] border p-3",
                          customerId === item.id
                            ? "border-primary bg-primary-soft/30"
                            : "border-border hover:bg-muted/40",
                        )}
                      >
                        <input
                          type="radio"
                          name="wizard-customer"
                          value={item.id}
                          checked={customerId === item.id}
                          onChange={() => setCustomerId(item.id)}
                          className="mt-1 accent-[var(--primary)]"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-sans text-sm font-medium">{item.name}</span>
                          <span className="block truncate font-sans text-[11px] text-muted-foreground">
                            {item.email}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </fieldset>
          </div>
        ) : null}

        {activeStep === "party" ? (
          <div className="flex flex-col gap-4">
            <fieldset>
              <legend className="mb-2 font-sans text-sm font-semibold">{t("wizard.party")}</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { key: "adults", value: adults, min: 1, set: (value: number) => changePax({ adults: value }) },
                  { key: "children", value: children, min: 0, set: (value: number) => changePax({ children: value }) },
                  { key: "infants", value: infants, min: 0, set: (value: number) => changePax({ infants: value }) },
                ].map((field) => (
                  <label key={field.key} className="flex flex-col gap-1">
                    <span className="font-sans text-xs font-medium text-muted-foreground">
                      {t(`wizard.${field.key}`)}
                    </span>
                    <input
                      type="number"
                      min={field.min}
                      value={field.value}
                      onChange={(event) =>
                        field.set(Math.max(field.min, Math.floor(Number(event.target.value) || 0)))
                      }
                      className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 font-sans text-sm font-semibold">{t("wizard.pricing")}</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.totalUsd")}
                  </span>
                  <span className="flex min-h-10 items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background px-2.5">
                    <span className="font-sans text-xs text-muted-foreground">$</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={totalInput}
                      onChange={(event) => {
                        setPriceTouched(true);
                        setTotalInput(event.target.value);
                      }}
                      className="min-h-9 w-full bg-transparent font-sans text-sm tabular focus-visible:outline-none"
                    />
                  </span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.paidUsd")}
                  </span>
                  <span className="flex min-h-10 items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background px-2.5">
                    <span className="font-sans text-xs text-muted-foreground">$</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={paidInput}
                      onChange={(event) => setPaidInput(event.target.value)}
                      className="min-h-9 w-full bg-transparent font-sans text-sm tabular focus-visible:outline-none"
                    />
                  </span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.status")}
                  </span>
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value as BookingStatus)}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    {BOOKING_STATUS_ORDER.map((option) => (
                      <option key={option} value={option}>
                        {t(`status.${option}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.channel")}
                  </span>
                  <select
                    value={channel}
                    onChange={(event) => setChannel(event.target.value as AdminBookingChannel)}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    {CHANNELS.map((option) => (
                      <option key={option} value={option}>
                        {t(`channel.${option}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.paymentMethod")}
                  </span>
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    {PAYMENT_METHODS.map((option) => (
                      <option key={option} value={option}>
                        {t(`paymentMethod.${option}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {t("wizard.coupon")}
                  </span>
                  <input
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    placeholder={t("wizard.couponPlaceholder")}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm uppercase focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  />
                </label>
              </div>
              <p className="mt-2 font-sans text-[11px] text-muted-foreground">
                {t("wizard.suggested", {
                  amount: formatPrice(suggestedTotal(tour, departure, adults, children, infants), {
                    locale,
                    currency: "USD",
                  }),
                })}
              </p>
            </fieldset>
          </div>
        ) : null}

        {activeStep === "review" ? (
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  label: t("detail.tour"),
                  value: tour ? tour.title[locale === "fa" ? "fa" : "en"] : "—",
                },
                {
                  label: t("detail.departure"),
                  value: departure ? formatDate(departure.startDate, locale) : t("wizard.noDeparture"),
                },
                { label: t("wizard.customer"), value: customer ? `${customer.name} · ${customer.email}` : "—" },
                {
                  label: t("wizard.party"),
                  value: t("peek.party", { adults, children, infants }),
                },
                { label: t("detail.total"), value: formatPrice(totalCents, { locale, currency: "USD" }) },
                {
                  label: t("detail.balance"),
                  value: formatPrice(Math.max(0, totalCents - paidCents), { locale, currency: "USD" }),
                },
                { label: t("wizard.status"), value: t(`status.${status}`) },
                { label: t("wizard.channel"), value: t(`channel.${channel}`) },
              ].map((item) => (
                <div key={item.label} className="rounded-[var(--radius-card)] border border-border bg-muted/30 p-3">
                  <dt className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="mt-1 break-words font-sans text-sm">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="font-sans text-[11px] text-muted-foreground">{t("wizard.reviewHint")}</p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
            {t(`wizard.errors.${error}`)}
          </p>
        ) : null}
        {failed ? (
          <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
            {t("wizard.failed")}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep((current) => Math.max(0, current - 1));
            }}
            disabled={step === 0}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted disabled:opacity-45"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("wizard.back")}
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              {t("wizard.next")}
              <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void submit()}
              disabled={submitting}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Check className="size-4" aria-hidden="true" />
              {submitting ? t("wizard.creating") : t("wizard.create")}
            </button>
          )}
        </div>
      </Panel>
    </>
  );
}
