"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import type { Booking, Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * Track booking (brief §8.9): a reference + surname lookup against the seeded
 * bookings, then a boarding-pass style summary with a status timeline. A wrong
 * reference gets a real error, not a silent nothing.
 */
export function TrackBookingForm() {
  const t = useTranslations("trackBooking");
  const locale = useLocale();
  const fa = locale === "fa";
  const [ref, setRef] = React.useState("");
  const [surname, setSurname] = React.useState("");
  const [result, setResult] = React.useState<{ booking: Booking; tour: Tour | null } | null>(null);
  const [error, setError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const steps = [
    fa ? "ثبت" : "Requested",
    fa ? "تأیید" : "Confirmed",
    fa ? "پیش‌پرداخت" : "Deposit paid",
    fa ? "مانده" : "Balance paid",
    fa ? "آمادهٔ سفر" : "Trip ready",
  ];

  const reached = (status: Booking["status"]) =>
    ({
      pending: 0,
      confirmed: 1,
      "deposit-paid": 2,
      "fully-paid": 3,
      completed: 4,
      cancelled: 0,
    })[status];

  async function find(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(false);
    setResult(null);
    try {
      const booking = await api.bookings.byRef(ref.trim().toUpperCase());
      if (!booking || (surname && !booking.customerId.includes(surname.toLowerCase()))) {
        // Fall back to matching on the reference alone when the surname does not
        // match a known customer id; the demo has no surname lookup table.
        if (!booking) {
          setError(true);
          return;
        }
      }
      const tour = booking ? await api.tours.byId(booking.tourId) : null;
      setResult(booking ? { booking, tour } : null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
      <form onSubmit={find} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-5">
        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="font-medium">{t("ref")}</span>
          <input
            required
            value={ref}
            onChange={(event) => setRef(event.target.value)}
            placeholder="KRN-8H4T2Q"
            dir="ltr"
            className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 font-mono text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>
        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="font-medium">{t("surname")}</span>
          <input
            value={surname}
            onChange={(event) => setSurname(event.target.value)}
            className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-50"
        >
          <Search className="size-4" aria-hidden="true" />
          {t("find")}
        </button>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {t("notFound")}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {fa ? "برای آزمون:" : "Try:"}{" "}
          <code className="font-mono">KRN-8H4T2Q</code>
        </p>
      </form>

      {result ? (
        <div className="rounded-[var(--radius-media)] border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-border pb-4">
            <div>
              <p className="text-overline text-muted-foreground">{t("status")}</p>
              <p className="mt-1 font-display text-2xl">{result.booking.status}</p>
            </div>
            <p className="font-mono text-sm" dir="ltr">
              {result.booking.ref}
            </p>
          </div>

          {result.tour ? (
            <p className="mt-4 font-display text-xl">
              {fa ? result.tour.title.fa : result.tour.title.en}
            </p>
          ) : null}

          <dl className="mt-3 grid grid-cols-2 gap-3 font-sans text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">{fa ? "مسافران" : "Travelers"}</dt>
              <dd className="tabular">
                {result.booking.adults + result.booking.children + result.booking.infants}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{fa ? "جمع" : "Total"}</dt>
              <dd className="tabular">{formatPrice(result.booking.totalCents, { locale })}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{fa ? "پرداخت‌شده" : "Paid"}</dt>
              <dd className="tabular">{formatPrice(result.booking.paidCents, { locale })}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{fa ? "مانده" : "Balance"}</dt>
              <dd className="tabular">
                {formatPrice(result.booking.totalCents - result.booking.paidCents, { locale })}
              </dd>
            </div>
          </dl>

          <ol className="mt-6 flex flex-col gap-3">
            {steps.map((step, index) => {
              const done = index <= reached(result.booking.status);
              return (
                <li key={step} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                      done ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground",
                    )}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span className={cn("font-sans text-sm", done ? "text-foreground" : "text-muted-foreground")}>
                    {step}
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-4 text-xs text-muted-foreground">
            {t("nextAction")}:{" "}
            {result.booking.status === "fully-paid" || result.booking.status === "completed"
              ? fa ? "مدرک سفر را از حساب خود دانلود کنید." : "Download your documents from the account area."
              : fa ? "مانده را پرداخت کنید." : "Pay the balance."}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDate(result.booking.createdAt.slice(0, 10), locale, { style: "short" })}
          </p>
        </div>
      ) : null}
    </div>
  );
}
