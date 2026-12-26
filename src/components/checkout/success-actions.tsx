"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarPlus, Download, Printer, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, formatDate } from "@/lib/format";
import type { Booking, Tour } from "@/lib/schemas";
import { QrCode } from "./qr-code";

/**
 * Success actions (brief §8.15): boarding-pass confirmation with a code, `.ics`
 * download, voucher and invoice download, share and print.
 *
 * The downloads are generated in the browser from the booking record — a
 * template has no server-side PDF job, and a print-ready document plus a real
 * `.ics` is more useful than a broken download link. `@react-pdf/renderer` is the
 * Phase 8 upgrade named in the handover.
 */
export function SuccessActions({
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
  const t = useTranslations("checkout.success");
  const locale = useLocale();
  const fa = locale === "fa";
  const [shared, setShared] = React.useState(false);

  const title = fa ? tour.title.fa : tour.title.en;

  function download(name: string, mime: string, content: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function addToCalendar() {
    const start = (departureDate ?? new Date().toISOString().slice(0, 10)).replace(/-/gu, "");
    const endDate = new Date(`${departureDate ?? new Date().toISOString().slice(0, 10)}T00:00:00Z`);
    endDate.setUTCDate(endDate.getUTCDate() + tour.durationDays - 1);
    const end = endDate.toISOString().slice(0, 10).replace(/-/gu, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Karvan//Booking//EN",
      "BEGIN:VEVENT",
      `UID:${booking.ref}@karvan`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:Booking ${booking.ref} · ${tour.durationDays} days`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    download(`${booking.ref}.ics`, "text/calendar", ics);
  }

  function downloadVoucher() {
    const lines = [
      `KARVAN — VOUCHER`,
      ``,
      `Booking:  ${booking.ref}`,
      `Tour:     ${title}`,
      `Dates:    ${departureDate ? formatDate(departureDate, locale) : "—"} · ${tour.durationDays} days`,
      `Party:    ${booking.adults + booking.children + booking.infants}`,
      `Total:    ${formatPrice(booking.totalCents, { locale })}`,
      `Paid:     ${formatPrice(booking.paidCents, { locale })}`,
      `Balance:  ${formatPrice(booking.totalCents - booking.paidCents, { locale })}`,
      ``,
      `Present this voucher at the airport counter and to the hotel on arrival.`,
    ];
    download(`${booking.ref}-voucher.txt`, "text/plain", lines.join("\n"));
  }

  function downloadInvoice() {
    const vat = Math.round(booking.totalCents * 0.09);
    const lines = [
      `KARVAN JOURNEYS LTD — INVOICE`,
      ``,
      `Invoice:  ${booking.ref}-INV`,
      `Issued:   ${new Date().toISOString().slice(0, 10)}`,
      `Billed to ${email}`,
      ``,
      `${title} — ${tour.durationDays} days`,
      `  Travellers            ${booking.adults + booking.children + booking.infants}`,
      `  Subtotal              ${formatPrice(booking.totalCents - vat, { locale })}`,
      `  VAT 9%                ${formatPrice(vat, { locale })}`,
      `  Total                 ${formatPrice(booking.totalCents, { locale })}`,
      `  Paid to date          ${formatPrice(booking.paidCents, { locale })}`,
      `  Balance due           ${formatPrice(booking.totalCents - booking.paidCents, { locale })}`,
      ``,
      `Payment method: ${booking.paymentMethod ?? "card"}`,
    ];
    download(`${booking.ref}-invoice.txt`, "text/plain", lines.join("\n"));
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      // Sharing cancelled or clipboard blocked — nothing to recover from.
    }
  }

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <Button variant="outline" onClick={addToCalendar}>
        <CalendarPlus className="size-4" aria-hidden="true" />
        {t("calendar")}
      </Button>
      <Button variant="outline" onClick={downloadVoucher}>
        <Download className="size-4" aria-hidden="true" />
        {t("voucher")}
      </Button>
      <Button variant="outline" onClick={downloadInvoice}>
        <Download className="size-4" aria-hidden="true" />
        {t("invoice")}
      </Button>
      <Button variant="ghost" onClick={share}>
        {shared ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
        {shared ? t("shareCopied") : t("share")}
      </Button>
      <Button variant="ghost" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden="true" />
        {t("print")}
      </Button>
      <span className="sr-only">
        <QrCode value={booking.ref} label={t("qrHint")} size={1} />
      </span>
    </div>
  );
}
