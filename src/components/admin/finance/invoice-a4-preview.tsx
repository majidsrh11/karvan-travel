"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatDate, formatPrice } from "@/lib/format";

/**
 * Live A4 invoice preview (brief §12 row 59). The paper keeps its own light
 * colours in both themes so it looks like the printed sheet.
 */
export function InvoiceA4Preview({
  number,
  customerName,
  amountCents,
  dueDate,
  issuedDate,
  status,
}: {
  number?: string;
  customerName?: string;
  amountCents?: number;
  dueDate?: string;
  issuedDate?: string;
  status?: string;
}) {
  const t = useTranslations("admin.invoices.preview");
  const locale = useLocale();
  const hasAmount = amountCents !== undefined && Number.isFinite(amountCents) && amountCents > 0;

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="rounded-[var(--radius-card)] border border-border bg-muted/40 p-4">
        <div
          className="mx-auto flex aspect-[210/297] w-full flex-col gap-4 bg-white p-7 text-[#0b1b26] shadow-md"
          aria-label={t("title")}
          role="img"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#0b1b26]/15 pb-3">
            <div>
              <p className="font-display text-2xl leading-none">Karvan</p>
              <p className="mt-1 text-[10px] text-[#0b1b26]/60">karvanjourneys.example</p>
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]">{t("invoice")}</p>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
            <dt className="text-[#0b1b26]/60">{t("number")}</dt>
            <dd className="text-end font-mono" dir="ltr">
              {number ?? t("draft")}
            </dd>
            <dt className="text-[#0b1b26]/60">{t("issued")}</dt>
            <dd className="text-end tabular" dir="ltr">
              {issuedDate ? formatDate(issuedDate.slice(0, 10), locale, { style: "short" }) : "—"}
            </dd>
            <dt className="text-[#0b1b26]/60">{t("due")}</dt>
            <dd className="text-end tabular" dir="ltr">
              {dueDate ? formatDate(dueDate.slice(0, 10), locale, { style: "short" }) : "—"}
            </dd>
            <dt className="text-[#0b1b26]/60">{t("status")}</dt>
            <dd className="text-end capitalize">{status ?? "—"}</dd>
          </dl>

          <div className="rounded-sm border border-[#0b1b26]/10 bg-[#0b1b26]/[0.03] px-3 py-2">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#0b1b26]/60">{t("billTo")}</p>
            <p className="mt-0.5 text-sm font-semibold">{customerName || t("noCustomer")}</p>
          </div>

          <div className="flex-1">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-[#0b1b26]/20 text-start">
                  <th scope="col" className="py-1.5 text-start font-semibold">
                    {t("description")}
                  </th>
                  <th scope="col" className="py-1.5 text-end font-semibold">
                    {t("amount")}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#0b1b26]/10">
                  <td className="py-2">{t("service")}</td>
                  <td className="py-2 text-end tabular" dir="ltr">
                    {hasAmount ? formatPrice(amountCents, { locale, currency: "USD" }) : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t-2 border-[#0b1b26] pt-3">
            <p className="text-sm font-semibold">{t("total")}</p>
            <p className="font-display text-xl tabular" dir="ltr">
              {hasAmount ? formatPrice(amountCents, { locale, currency: "USD" }) : "—"}
            </p>
          </div>
          <p className="text-[10px] text-[#0b1b26]/55">{t("footer")}</p>
        </div>
      </div>
    </div>
  );
}
