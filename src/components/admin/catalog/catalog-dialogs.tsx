"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { api } from "@/lib/api/client";
import type { Destination } from "@/lib/schemas";
import type {
  AdminDestinationInput,
  AdminExtraInput,
  AdminExtraRow,
  AdminStayInput,
  AdminStayRow,
} from "@/lib/schemas/admin";

const REGIONS = ["asia", "europe", "mena", "africa", "americas", "oceania"] as const;
const CATEGORIES = ["insurance", "transfer", "activity", "upgrade", "night"] as const;

const inputClass =
  "min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]";

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/40 p-4 py-[6vh]">
      <button type="button" aria-label={title} onClick={onClose} className="absolute inset-0" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-2xl rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl leading-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="font-sans text-[11px] font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Actions({
  busy,
  onClose,
  saveLabel,
  savingLabel,
  cancelLabel,
}: {
  busy: boolean;
  onClose: () => void;
  saveLabel: string;
  savingLabel: string;
  cancelLabel: string;
}) {
  return (
    <div className="mt-4 flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
      >
        {cancelLabel}
      </button>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
      >
        {busy ? savingLabel : saveLabel}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------- destination */

export function DestinationDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Destination | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.destinations.form");
  const [form, setForm] = React.useState({
    nameEn: initial?.name.en ?? "",
    nameFa: initial?.name.fa ?? "",
    countryEn: initial?.country.en ?? "",
    countryFa: initial?.country.fa ?? "",
    countryCode: initial?.countryCode ?? "",
    region: initial?.region ?? "asia",
    lat: String(initial?.lat ?? 0),
    lng: String(initial?.lng ?? 0),
    currency: initial?.currency ?? "USD",
    timezone: initial?.timezone ?? "UTC",
    bestMonths: (initial?.bestMonths ?? []).join(", "),
    summaryEn: initial?.summary.en ?? "",
    summaryFa: initial?.summary.fa ?? "",
    visaEn: initial?.visaNote.en ?? "",
    visaFa: initial?.visaNote.fa ?? "",
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const input: AdminDestinationInput = {
        nameEn: form.nameEn,
        nameFa: form.nameFa,
        countryEn: form.countryEn,
        countryFa: form.countryFa,
        countryCode: form.countryCode,
        region: form.region,
        lat: Number(form.lat) || 0,
        lng: Number(form.lng) || 0,
        currency: form.currency,
        timezone: form.timezone,
        bestMonths: form.bestMonths
          .split(",")
          .map((part) => Number(part.trim()))
          .filter((month) => Number.isInteger(month) && month >= 1 && month <= 12),
        summaryEn: form.summaryEn,
        summaryFa: form.summaryFa,
        visaEn: form.visaEn,
        visaFa: form.visaFa,
      };
      if (initial) await api.admin.destinations.update(initial.id, input);
      else await api.admin.destinations.create(input);
      onSaved();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? t("titleEdit") : t("titleNew")} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("nameEn")}>
          <input className={inputClass} value={form.nameEn} onChange={(e) => set("nameEn", e.target.value)} required />
        </Field>
        <Field label={t("nameFa")}>
          <input className={inputClass} value={form.nameFa} onChange={(e) => set("nameFa", e.target.value)} required />
        </Field>
        <Field label={t("countryEn")}>
          <input className={inputClass} value={form.countryEn} onChange={(e) => set("countryEn", e.target.value)} required />
        </Field>
        <Field label={t("countryFa")}>
          <input className={inputClass} value={form.countryFa} onChange={(e) => set("countryFa", e.target.value)} required />
        </Field>
        <Field label={t("countryCode")}>
          <input className={inputClass} value={form.countryCode} maxLength={2} onChange={(e) => set("countryCode", e.target.value)} required />
        </Field>
        <Field label={t("region")}>
          <select className={inputClass} value={form.region} onChange={(e) => set("region", e.target.value)}>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("lat")}>
          <input className={inputClass} type="number" step="0.0001" value={form.lat} onChange={(e) => set("lat", e.target.value)} />
        </Field>
        <Field label={t("lng")}>
          <input className={inputClass} type="number" step="0.0001" value={form.lng} onChange={(e) => set("lng", e.target.value)} />
        </Field>
        <Field label={t("currency")}>
          <input className={inputClass} value={form.currency} maxLength={3} onChange={(e) => set("currency", e.target.value)} required />
        </Field>
        <Field label={t("timezone")}>
          <input className={inputClass} value={form.timezone} onChange={(e) => set("timezone", e.target.value)} required />
        </Field>
        <Field label={t("bestMonths")}>
          <input className={inputClass} value={form.bestMonths} onChange={(e) => set("bestMonths", e.target.value)} />
        </Field>
        <div className="hidden sm:block" />
        <Field label={t("summaryEn")}>
          <input className={inputClass} value={form.summaryEn} onChange={(e) => set("summaryEn", e.target.value)} required />
        </Field>
        <Field label={t("summaryFa")}>
          <input className={inputClass} value={form.summaryFa} onChange={(e) => set("summaryFa", e.target.value)} required />
        </Field>
        <Field label={t("visaEn")}>
          <input className={inputClass} value={form.visaEn} onChange={(e) => set("visaEn", e.target.value)} required />
        </Field>
        <Field label={t("visaFa")}>
          <input className={inputClass} value={form.visaFa} onChange={(e) => set("visaFa", e.target.value)} required />
        </Field>
        {error ? <p className="text-xs text-destructive sm:col-span-2">{error}</p> : null}
        <div className="sm:col-span-2">
          <Actions
            busy={busy}
            onClose={onClose}
            saveLabel={t("save")}
            savingLabel={t("saving")}
            cancelLabel={t("cancel")}
          />
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------- extra */

export function ExtraDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial?: AdminExtraRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.extras.form");
  const [form, setForm] = React.useState({
    nameEn: initial?.name.en ?? "",
    nameFa: initial?.name.fa ?? "",
    category: initial?.category ?? "activity",
    price: initial ? String(initial.priceCents / 100) : "",
    descriptionEn: initial?.description.en ?? "",
    descriptionFa: initial?.description.fa ?? "",
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const input: AdminExtraInput = {
        nameEn: form.nameEn,
        nameFa: form.nameFa,
        category: form.category as AdminExtraInput["category"],
        priceCents: Math.round((Number(form.price) || 0) * 100),
        descriptionEn: form.descriptionEn,
        descriptionFa: form.descriptionFa,
      };
      if (initial) await api.admin.extras.update(initial.id, input);
      else await api.admin.extras.create(input);
      onSaved();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? t("titleEdit") : t("titleNew")} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("nameEn")}>
          <input className={inputClass} value={form.nameEn} onChange={(e) => set("nameEn", e.target.value)} required />
        </Field>
        <Field label={t("nameFa")}>
          <input className={inputClass} value={form.nameFa} onChange={(e) => set("nameFa", e.target.value)} required />
        </Field>
        <Field label={t("category")}>
          <select className={inputClass} value={form.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("price")}>
          <input className={inputClass} type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required />
        </Field>
        <Field label={t("descriptionEn")}>
          <input className={inputClass} value={form.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} required />
        </Field>
        <Field label={t("descriptionFa")}>
          <input className={inputClass} value={form.descriptionFa} onChange={(e) => set("descriptionFa", e.target.value)} required />
        </Field>
        {error ? <p className="text-xs text-destructive sm:col-span-2">{error}</p> : null}
        <div className="sm:col-span-2">
          <Actions
            busy={busy}
            onClose={onClose}
            saveLabel={t("save")}
            savingLabel={t("saving")}
            cancelLabel={t("cancel")}
          />
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------- stay */

export function StayDialog({
  initial,
  destinations,
  onClose,
  onSaved,
}: {
  initial?: AdminStayRow | null;
  destinations: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.stays.form");
  const [form, setForm] = React.useState({
    nameEn: initial?.name.en ?? "",
    nameFa: initial?.name.fa ?? "",
    destinationId: initial?.destinationId ?? destinations[0]?.id ?? "",
    stars: String(initial?.stars ?? 4),
    roomTypeEn: initial?.roomType.en ?? "",
    roomTypeFa: initial?.roomType.fa ?? "",
    rating: String(initial?.rating ?? 4.5),
    amenities: (initial?.amenities ?? []).join(", "),
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const input: AdminStayInput = {
        nameEn: form.nameEn,
        nameFa: form.nameFa,
        destinationId: form.destinationId,
        stars: Number(form.stars) || 1,
        roomTypeEn: form.roomTypeEn,
        roomTypeFa: form.roomTypeFa,
        rating: Number(form.rating) || 0,
        amenities: form.amenities
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
      };
      if (initial) await api.admin.stays.update(initial.id, input);
      else await api.admin.stays.create(input);
      onSaved();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? t("titleEdit") : t("titleNew")} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("nameEn")}>
          <input className={inputClass} value={form.nameEn} onChange={(e) => set("nameEn", e.target.value)} required />
        </Field>
        <Field label={t("nameFa")}>
          <input className={inputClass} value={form.nameFa} onChange={(e) => set("nameFa", e.target.value)} required />
        </Field>
        <Field label={t("destination")}>
          <select className={inputClass} value={form.destinationId} onChange={(e) => set("destinationId", e.target.value)} required>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("stars")}>
          <input className={inputClass} type="number" min={1} max={5} value={form.stars} onChange={(e) => set("stars", e.target.value)} required />
        </Field>
        <Field label={t("roomTypeEn")}>
          <input className={inputClass} value={form.roomTypeEn} onChange={(e) => set("roomTypeEn", e.target.value)} required />
        </Field>
        <Field label={t("roomTypeFa")}>
          <input className={inputClass} value={form.roomTypeFa} onChange={(e) => set("roomTypeFa", e.target.value)} required />
        </Field>
        <Field label={t("rating")}>
          <input className={inputClass} type="number" min={0} max={5} step="0.1" value={form.rating} onChange={(e) => set("rating", e.target.value)} />
        </Field>
        <Field label={t("amenities")}>
          <input className={inputClass} value={form.amenities} onChange={(e) => set("amenities", e.target.value)} />
        </Field>
        {error ? <p className="text-xs text-destructive sm:col-span-2">{error}</p> : null}
        <div className="sm:col-span-2">
          <Actions
            busy={busy}
            onClose={onClose}
            saveLabel={t("save")}
            savingLabel={t("saving")}
            cancelLabel={t("cancel")}
          />
        </div>
      </form>
    </Modal>
  );
}
