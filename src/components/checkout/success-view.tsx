"use client";

import { useLocale, useTranslations } from "next-intl";
import { Check, PartyPopper } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { QrCode } from "./qr-code";
import { SuccessActions } from "./success-actions";
import type { Booking, Tour } from "@/lib/schemas";

/**
 * The success screen body. It is a client component so the page can render it
 * from a server lookup (seeded refs) or from the browser's persisted booking
 * overlay (a ref created seconds ago by `/checkout`, L-040).
 */
export function SuccessView({
  booking,
  tour,
  departureDate,
  email,
}: {
  booking: Booking;
  tour: Tour;
  departureDate: string | null;
  email: string;
}) {
  const locale = useLocale();
  const t = useTranslations("checkout.success");
  const td = useTranslations("trackBooking");
  const fa = locale === "fa";
  const party = booking.adults + booking.children + booking.infants;

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-10 sm:px-6">
      <div className="flex items-center gap-2 font-sans text-sm font-semibold text-success">
        <PartyPopper className="size-4" aria-hidden="true" />
        {t("title")}
      </div>
      <h1 className="mt-1 font-display text-3xl sm:text-4xl">
        {fa ? tour.title.fa : tour.title.en}
      </h1>
      <p className="mt-2 max-w-prose font-sans text-sm text-muted-foreground">
        {t("lede", { email: email || "—" })}
      </p>

      {/* Boarding pass */}
      <div className="mt-6 overflow-hidden rounded-[var(--radius-media)] border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-overline text-muted-foreground">{t("boardingPass")}</p>
            <p className="mt-1 font-mono text-2xl tracking-wide" dir="ltr">
              {booking.ref}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 font-sans text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] text-muted-foreground">{td("status")}</dt>
                <dd className="font-semibold capitalize">{booking.status.replace("-", " ")}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("travellers")}</dt>
                <dd className="tabular">{party}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{t("total")}</dt>
                <dd className="tabular">{formatPrice(booking.paidCents, { locale })}</dd>
              </div>
              {departureDate ? (
                <div className="col-span-2 sm:col-span-3">
                  <dt className="text-[11px] text-muted-foreground">{t("dates")}</dt>
                  <dd>{formatDate(departureDate, locale)}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1">
            <QrCode value={booking.ref} label={t("qrHint")} size={124} />
            <p className="font-sans text-[10px] text-muted-foreground">{t("qrHint")}</p>
          </div>
        </div>

        {/* perforation */}
        <div className="relative h-0 border-t border-dashed border-border">
          <span className="absolute -top-2 -start-2 size-4 rounded-full bg-background" aria-hidden="true" />
          <span className="absolute -top-2 -end-2 size-4 rounded-full bg-background" aria-hidden="true" />
        </div>

        <div className="p-5">
          <h2 className="font-sans text-sm font-semibold">{t("next")}</h2>
          <ol className="mt-2 flex flex-col gap-2">
            {[t("next1"), t("next2"), t("next3")].map((line) => (
              <li key={line} className="flex items-start gap-2 font-sans text-sm text-muted-foreground">
                <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Check className="size-2.5" aria-hidden="true" />
                </span>
                {line}
              </li>
            ))}
          </ol>

          <SuccessActions booking={booking} tour={tour} departureDate={departureDate} email={email} />
        </div>
      </div>

      {/* Guest account prompt */}
      <div className="mt-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl">{t("guestTitle")}</h2>
          <p className="mt-1 font-sans text-sm text-muted-foreground">{t("guestLede")}</p>
        </div>
        <Link
          href="/register"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {t("guestCta")}
        </Link>
      </div>

      <p className="mt-6 font-sans text-xs text-muted-foreground">
        {fa ? "رزرو را بعداً با کد" : "Track this booking later with"}{" "}
        <Link href="/track-booking" className="underline underline-offset-2 hover:text-foreground">
          {td("title")}
        </Link>{" "}
        · <span className="font-mono" dir="ltr">{booking.ref}</span>
      </p>
    </div>
  );
}
