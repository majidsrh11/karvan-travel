"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { CreditCard, Download, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import {
  cardBrandFromNumber,
  cardExpiringSoon,
  cardIsExpired,
  currentYearMonth,
} from "@/lib/account/logic";
import { CardPreview, formatExpiry } from "@/components/checkout/card-preview";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  PillTabs,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type TxFilter = "all" | "payment" | "refund" | "gift-card";

function downloadReceipt(filename: string, lines: string[]) {
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function PaymentsView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [open, setOpen] = React.useState(false);
  const [number, setNumber] = React.useState("");
  const [name, setName] = React.useState("");
  const [expiry, setExpiry] = React.useState("");
  const [cvc, setCvc] = React.useState("");
  const [flipped, setFlipped] = React.useState(false);
  const [cardError, setCardError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = React.useState<string | null>(null);
  const [txFilter, setTxFilter] = React.useState<TxFilter>("all");
  const [txSearch, setTxSearch] = React.useState("");

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [cards, transactions, invoices, refunds, giftCards, bookings] = await Promise.all([
      api.accountPayments.cards(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.transactions(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.invoices(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.refunds(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.giftCards(ACCOUNT_CUSTOMER_ID),
      api.bookings.list(ACCOUNT_CUSTOMER_ID),
    ]);
    return { cards, transactions, invoices, refunds, giftCards, bookings };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { cards, transactions, invoices, refunds, giftCards, bookings } = query.data;
  const now = currentYearMonth();
  const bookingRefById = new Map(bookings.map((booking) => [booking.id, booking.ref]));
  const giftTotal = giftCards.reduce((sum, card) => sum + card.balanceCents, 0);

  const filteredTx = transactions
    .filter((tx) => txFilter === "all" || tx.kind === txFilter)
    .filter((tx) => {
      const needle = txSearch.trim().toLowerCase();
      if (!needle) return true;
      return (
        tx.reference.toLowerCase().includes(needle) ||
        tx.label.en.toLowerCase().includes(needle) ||
        tx.label.fa.toLowerCase().includes(needle)
      );
    });

  async function addCard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCardError(null);
    const digits = number.replace(/\D/gu, "");
    const parts = expiry.trim().split("/");
    const month = Number(parts[0]);
    const yearShort = Number(parts[1]);
    const year = yearShort < 100 ? 2000 + yearShort : yearShort;
    if (
      digits.length < 12 ||
      !name.trim() ||
      parts.length !== 2 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(yearShort) ||
      cardIsExpired(month, year, now)
    ) {
      setCardError(t("payments.invalidCard"));
      return;
    }
    setBusy(true);
    try {
      await api.accountPayments.addCard(ACCOUNT_CUSTOMER_ID, {
        holder: name,
        last4: digits.slice(-4),
        brand: cardBrandFromNumber(digits),
        expiryMonth: month,
        expiryYear: year,
      });
      setNumber("");
      setName("");
      setExpiry("");
      setCvc("");
      setOpen(false);
      setMessage(t("payments.cardAdded"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function setDefault(id: string) {
    await api.accountPayments.setDefaultCard(ACCOUNT_CUSTOMER_ID, id);
    setMessage(t("payments.defaultSet"));
    query.reload();
  }

  async function removeCard(id: string) {
    await api.accountPayments.removeCard(id);
    setConfirmRemove(null);
    setMessage(t("payments.cardRemoved"));
    query.reload();
  }

  return (
    <div>
      <PageHeader title={t("payments.title")} lede={t("payments.lede")} />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      {/* Saved methods */}
      <Panel
        title={t("payments.methodsTitle")}
        subtitle={t("payments.methodsSubtitle")}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button variant="outline" size="sm">
                  <Plus className="size-3.5" aria-hidden="true" />
                  {t("payments.addCard")}
                </Button>
              }
            />
            <DialogContent title={t("payments.addTitle")} closeLabel={t("common.close")}>
              <form onSubmit={addCard} className="flex flex-col gap-4" noValidate>
                <CardPreview
                  flipped={flipped}
                  number={number}
                  name={name}
                  expiry={expiry}
                  cvc={cvc}
                  brandLabel={t("payments.brandLabel")}
                />
                <Field label={t("payments.cardNumber")} htmlFor="pay-card-number" error={cardError ?? undefined}>
                  <Input
                    id="pay-card-number"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    dir="ltr"
                    placeholder="4242 4242 4242 4242"
                    value={number}
                    onChange={(event) => setNumber(event.target.value.replace(/[^\d\s]/gu, "").slice(0, 19))}
                  />
                </Field>
                <Field label={t("payments.cardName")} htmlFor="pay-card-name">
                  <Input
                    id="pay-card-name"
                    autoComplete="cc-name"
                    dir="ltr"
                    placeholder="SARA AHMADI"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("payments.expiry")} htmlFor="pay-card-expiry">
                    <Input
                      id="pay-card-expiry"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      dir="ltr"
                      placeholder="MM/YY"
                      value={expiry}
                      onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                    />
                  </Field>
                  <Field label={t("payments.cvc")} htmlFor="pay-card-cvc">
                    <Input
                      id="pay-card-cvc"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      dir="ltr"
                      placeholder="123"
                      maxLength={4}
                      value={cvc}
                      onChange={(event) => setCvc(event.target.value.replace(/\D/gu, "").slice(0, 4))}
                      onFocus={() => setFlipped(true)}
                      onBlur={() => setFlipped(false)}
                    />
                  </Field>
                </div>
                <p className="font-sans text-[11px] text-muted-foreground">{t("payments.cardNumberHint")}</p>
                <Button type="submit" loading={busy}>
                  {t("payments.saveCard")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const expired = cardIsExpired(card.expiryMonth, card.expiryYear, now);
            const expiring = !expired && cardExpiringSoon(card.expiryMonth, card.expiryYear, now);
            return (
              <div key={card.id} className="flex flex-col gap-3">
                <div className="relative aspect-[1.6] overflow-hidden rounded-[14px] bg-night p-4 text-night-foreground shadow-md">
                  <div className="absolute -end-8 -top-10 size-32 rounded-full bg-[var(--accent)]/25 blur-2xl" aria-hidden="true" />
                  <div className="flex items-start justify-between">
                    <span className="font-display text-lg">Karvan</span>
                    <span className="font-sans text-[10px] font-semibold uppercase tracking-widest opacity-80">
                      {card.brand}
                    </span>
                  </div>
                  <p className="mt-5 font-mono text-base tracking-wider" dir="ltr">
                    •••• •••• •••• {card.last4}
                  </p>
                  <div className="mt-3 flex items-end justify-between gap-2 font-sans text-[10px] uppercase tracking-wide">
                    <span className="truncate opacity-85">{card.holder}</span>
                    <span className="font-mono" dir="ltr">
                      {String(card.expiryMonth).padStart(2, "0")}/{String(card.expiryYear).slice(-2)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {card.isDefault ? <StatusPill status="confirmed" label={t("payments.default")} /> : null}
                  {expired ? (
                    <StatusPill status="expired" label={t("payments.expired")} />
                  ) : expiring ? (
                    <StatusPill status="expiring" label={t("payments.expiring")} />
                  ) : null}
                  {!card.isDefault ? (
                    <Button size="sm" variant="outline" onClick={() => void setDefault(card.id)}>
                      {t("payments.setDefault")}
                    </Button>
                  ) : null}
                  {confirmRemove === card.id ? (
                    <Button size="sm" variant="destructive" onClick={() => void removeCard(card.id)}>
                      {t("common.confirm")}
                    </Button>
                  ) : (
                    <button
                      type="button"
                      aria-label={t("payments.remove")}
                      title={t("payments.removeConfirm")}
                      onClick={() => setConfirmRemove(card.id)}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Gift cards & credit */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Panel title={t("payments.giftTitle")} subtitle={t("payments.giftSubtitle")}>
          <p className="font-sans text-xs text-muted-foreground">{t("payments.giftBalance")}</p>
          <p className="mt-1 font-display text-3xl tabular">{formatPrice(giftTotal, { locale })}</p>
          {giftCards.length === 0 ? (
            <p className="mt-3 font-sans text-sm text-muted-foreground">{t("payments.giftEmpty")}</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {giftCards.map((card) => (
                <li key={card.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border px-3 py-2">
                  <div>
                    <p className="font-mono text-xs">{card.code}</p>
                    <p className="font-sans text-[11px] text-muted-foreground">{card.recipientName}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-sans text-sm font-semibold tabular">{formatPrice(card.balanceCents, { locale })}</p>
                    <StatusPill status={card.status === "active" ? "valid" : card.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Refunds tracker */}
        <Panel title={t("payments.refundsTitle")} subtitle={t("payments.refundsSubtitle")}>
          {refunds.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("payments.refundsEmpty")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {refunds.slice(0, 5).map((refund) => (
                <li key={refund.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-mono text-xs">{bookingRefById.get(refund.bookingId) ?? refund.bookingId}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {refund.reason} · {formatDate(refund.createdAt.slice(0, 10), locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-sm font-semibold tabular">{formatPrice(refund.amountCents, { locale })}</span>
                    <StatusPill status={refund.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Transactions */}
      <div className="mt-5">
        <Panel title={t("payments.txTitle")} subtitle={t("payments.txSubtitle")}>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <PillTabs
              ariaLabel={t("payments.txTitle")}
              active={txFilter}
              onChange={(id) => setTxFilter(id as TxFilter)}
              tabs={[
                { id: "all", label: t("payments.txAll") },
                { id: "payment", label: t("payments.txPayments") },
                { id: "refund", label: t("payments.txRefunds") },
                { id: "gift-card", label: t("payments.txGift") },
              ]}
            />
            <input
              type="search"
              value={txSearch}
              onChange={(event) => setTxSearch(event.target.value)}
              placeholder={t("payments.txSearch")}
              aria-label={t("common.search")}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] sm:max-w-xs"
            />
          </div>
          {filteredTx.length === 0 ? (
            <EmptyState icon={<CreditCard className="size-5" aria-hidden="true" />} title={t("payments.txEmpty")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-start font-sans text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.txReference")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("common.details")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.txMethod")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.txDate")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.txStatus")}</th>
                    <th className="py-2 pe-4 text-end font-medium">{t("payments.txAmount")}</th>
                    <th className="py-2 text-end font-medium">{t("payments.txDownload")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTx.map((tx) => (
                    <tr key={tx.id} className="border-b border-border last:border-0">
                      <td className="py-3 pe-4 font-mono text-xs" dir="ltr">{tx.reference}</td>
                      <td className="max-w-56 truncate py-3 pe-4">{locale === "fa" ? tx.label.fa : tx.label.en}</td>
                      <td className="py-3 pe-4 capitalize">{tx.method.replace("-", " ")}</td>
                      <td className="whitespace-nowrap py-3 pe-4">{formatDate(tx.createdAt.slice(0, 10), locale)}</td>
                      <td className="py-3 pe-4">
                        <StatusPill status={tx.status} />
                      </td>
                      <td className="whitespace-nowrap py-3 pe-4 text-end tabular font-semibold">
                        {formatPrice(tx.amountCents, { locale })}
                      </td>
                      <td className="py-3 text-end">
                        <button
                          type="button"
                          onClick={() =>
                            downloadReceipt(`receipt-${tx.reference}.txt`, [
                              `Karvan receipt ${tx.reference}`,
                              `Date: ${tx.createdAt}`,
                              `Description: ${tx.label.en}`,
                              `Method: ${tx.method}`,
                              `Amount (USD cents): ${tx.amountCents}`,
                              `Status: ${tx.status}`,
                            ])
                          }
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 text-xs font-semibold hover:bg-muted"
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          {t("payments.txDownload")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      {/* Invoices */}
      <div className="mt-5">
        <Panel title={t("payments.invoicesTitle")} subtitle={t("payments.invoicesSubtitle")}>
          {invoices.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("payments.invoicesEmpty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-start font-sans text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.invoiceNumber")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.invoiceIssued")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.invoiceDue")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("payments.invoiceStatus")}</th>
                    <th className="py-2 pe-4 text-end font-medium">{t("payments.invoiceAmount")}</th>
                    <th className="py-2 text-end font-medium">{t("common.download")}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.slice(0, 6).map((invoice) => (
                    <tr key={invoice.id} className="border-b border-border last:border-0">
                      <td className="py-3 pe-4 font-mono text-xs">{invoice.number}</td>
                      <td className="py-3 pe-4">{formatDate(invoice.issuedAt.slice(0, 10), locale)}</td>
                      <td className="py-3 pe-4">{formatDate(invoice.dueDate, locale)}</td>
                      <td className="py-3 pe-4">
                        <StatusPill status={invoice.status} />
                      </td>
                      <td className="py-3 pe-4 text-end tabular font-semibold">{formatPrice(invoice.amountCents, { locale })}</td>
                      <td className="py-3 text-end">
                        <button
                          type="button"
                          onClick={() =>
                            downloadReceipt(`${invoice.number}.txt`, [
                              `Karvan invoice ${invoice.number}`,
                              `Issued: ${invoice.issuedAt}`,
                              `Due: ${invoice.dueDate}`,
                              `Amount (USD cents): ${invoice.amountCents}`,
                              `Status: ${invoice.status}`,
                            ])
                          }
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 text-xs font-semibold hover:bg-muted"
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          {t("common.download")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
