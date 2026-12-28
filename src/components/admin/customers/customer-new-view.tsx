"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import type { Tier } from "@/lib/schemas";
import { PageHeader, Panel } from "../ui";

const inputClass =
  "min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]";

/** Quick-create customer form (shell "+" menu → customer). */
export function CustomerNewView() {
  const t = useTranslations("admin.customers.form");
  const router = useRouter();
  const [form, setForm] = React.useState({
    firstName: "",
    lastName: "",
    email: "",
    country: "",
    phone: "",
    tier: "explorer" as Tier,
    language: "en" as "en" | "fa",
    marketingOptIn: false,
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const customer = await api.admin.customers.create({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        country: form.country,
        phone: form.phone,
        tier: form.tier,
        language: form.language,
        marketingOptIn: form.marketingOptIn,
      });
      router.push(`/admin/customers/${customer.id}`);
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("lede")}
        action={
          <button
            type="button"
            onClick={() => router.push("/admin/customers")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t("back")}
          </button>
        }
      />
      <Panel bodyClassName="flex flex-col gap-3">
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("firstName")}</span>
            <input className={inputClass} value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("lastName")}</span>
            <input className={inputClass} value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("email")}</span>
            <input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("country")}</span>
            <input className={inputClass} value={form.country} maxLength={2} placeholder="PT" onChange={(e) => set("country", e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("phone")}</span>
            <input className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("tier")}</span>
            <select className={inputClass} value={form.tier} onChange={(e) => set("tier", e.target.value as Tier)}>
              <option value="explorer">explorer</option>
              <option value="voyager">voyager</option>
              <option value="nomad-elite">nomad-elite</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("language")}</span>
            <select className={inputClass} value={form.language} onChange={(e) => set("language", e.target.value as "en" | "fa")}>
              <option value="en">English</option>
              <option value="fa">فارسی</option>
            </select>
          </label>
          <label className="flex min-h-9 items-center gap-2 self-end font-sans text-xs">
            <input
              type="checkbox"
              checked={form.marketingOptIn}
              onChange={(e) => set("marketingOptIn", e.target.checked)}
              className="size-3.5 accent-[var(--primary)]"
            />
            {t("marketingOptIn")}
          </label>
          {error ? <p className="text-xs text-destructive sm:col-span-2">{error}</p> : null}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
            >
              {busy ? t("saving") : t("save")}
            </button>
          </div>
        </form>
      </Panel>
    </>
  );
}
