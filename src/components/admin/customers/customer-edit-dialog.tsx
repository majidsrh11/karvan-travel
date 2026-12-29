"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api/client";
import type { Customer, Tier } from "@/lib/schemas";
import type { AdminCustomerPatch } from "@/lib/schemas/admin";

const TIERS: Tier[] = ["explorer", "voyager", "nomad-elite"];

/**
 * Shared customer edit form: opened from the customer profile and from a
 * booking's customer card, so both write through `api.admin.customers.update`
 * and persist via the customers overlay (L-059).
 */
export function CustomerEditDialog({
  customer,
  onClose,
  onSaved,
}: {
  customer: Pick<
    Customer,
    "id" | "firstName" | "lastName" | "email" | "phone" | "country" | "tier" | "marketingOptIn"
  >;
  onClose: () => void;
  onSaved?: (customer: Customer) => void;
}) {
  const t = useTranslations("admin.customers");
  const [firstName, setFirstName] = React.useState(customer.firstName);
  const [lastName, setLastName] = React.useState(customer.lastName);
  const [email, setEmail] = React.useState(customer.email);
  const [phone, setPhone] = React.useState(customer.phone);
  const [country, setCountry] = React.useState(customer.country);
  const [tier, setTier] = React.useState<Tier>(customer.tier);
  const [marketingOptIn, setMarketingOptIn] = React.useState(customer.marketingOptIn);
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const patch: AdminCustomerPatch = {};
    if (firstName.trim() !== customer.firstName) patch.firstName = firstName;
    if (lastName.trim() !== customer.lastName) patch.lastName = lastName;
    if (email.trim() !== customer.email) patch.email = email;
    if (phone.trim() !== customer.phone) patch.phone = phone;
    if (country.trim().toUpperCase() !== customer.country) patch.country = country;
    if (tier !== customer.tier) patch.tier = tier;
    if (marketingOptIn !== customer.marketingOptIn) patch.marketingOptIn = marketingOptIn;
    try {
      const updated = await api.admin.customers.update(customer.id, patch);
      onSaved?.(updated);
      onClose();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={t("edit.cancel")}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={t("edit.title")}
        onSubmit={submit}
        className="relative flex w-full max-w-md flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-2xl"
      >
        <div>
          <h2 className="font-display text-lg leading-tight">{t("edit.title")}</h2>
          <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">{t("edit.lede")}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.firstName")}
            </span>
            <input
              name="customer-first-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.lastName")}
            </span>
            <input
              name="customer-last-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.email")}
            </span>
            <input
              name="customer-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.phone")}
            </span>
            <input
              name="customer-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.country")}
            </span>
            <input
              name="customer-country"
              value={country}
              maxLength={2}
              onChange={(event) => setCountry(event.target.value.toUpperCase())}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm uppercase focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.tier")}
            </span>
            <select
              name="customer-tier"
              value={tier}
              onChange={(event) => setTier(event.target.value as Tier)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              {TIERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-9 items-center gap-2 font-sans text-xs">
            <input
              type="checkbox"
              name="customer-marketing"
              checked={marketingOptIn}
              onChange={(event) => setMarketingOptIn(event.target.checked)}
              className="size-3.5 accent-[var(--primary)]"
            />
            {t("edit.marketingOptIn")}
          </label>
        </div>
        {failed ? (
          <p role="alert" className="font-sans text-xs text-destructive">
            {t("edit.failed")}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            {t("edit.cancel")}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-9 rounded-full bg-primary px-3.5 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
          >
            {busy ? t("edit.saving") : t("edit.save")}
          </button>
        </div>
      </form>
    </div>
  );
}
