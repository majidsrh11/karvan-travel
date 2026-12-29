"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api/client";
import type { DepartureStatus } from "@/lib/schemas";
import type {
  AdminDepartureDetail,
  AdminDepartureOptions,
  AdminDeparturePatch,
} from "@/lib/schemas/admin";

const STATUSES: DepartureStatus[] = [
  "guaranteed",
  "few-seats",
  "sold-out",
  "waitlist",
  "on-request",
];

/** Edit date, capacity, status, guide and price override for one departure. */
export function DepartureEditDialog({
  detail,
  options,
  onClose,
  onSaved,
}: {
  detail: AdminDepartureDetail;
  options: AdminDepartureOptions;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.departures");
  const row = detail.row;
  const [startDate, setStartDate] = React.useState(row.startDate);
  const [capacity, setCapacity] = React.useState(String(row.capacity));
  const [status, setStatus] = React.useState<DepartureStatus>(row.status);
  const [guideId, setGuideId] = React.useState(row.guideId ?? "");
  const [priceInput, setPriceInput] = React.useState(
    row.priceIsOverride ? String(row.priceCents / 100) : "",
  );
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
    const patch: AdminDeparturePatch = {};
    if (startDate && startDate !== row.startDate) patch.startDate = startDate;
    const nextCapacity = Math.max(1, Math.round(Number(capacity) || row.capacity));
    if (nextCapacity !== row.capacity) patch.capacity = nextCapacity;
    if (status !== row.status) patch.status = status;
    if ((guideId || null) !== row.guideId) patch.guideId = guideId || null;
    const trimmedPrice = priceInput.trim();
    const nextPrice = trimmedPrice === "" ? null : Math.max(0, Math.round(Number(trimmedPrice) * 100));
    if (nextPrice !== null && !Number.isFinite(nextPrice)) {
      setBusy(false);
      return;
    }
    if (nextPrice !== (row.priceIsOverride ? row.priceCents : null)) patch.priceCents = nextPrice;
    try {
      if (Object.keys(patch).length > 0) await api.admin.departures.update(row.id, patch);
      onSaved();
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
              {t("edit.startDate")}
            </span>
            <input
              name="departure-start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.capacity")}
            </span>
            <input
              name="departure-capacity"
              type="number"
              min={1}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.status")}
            </span>
            <select
              name="departure-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as DepartureStatus)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {t(`status.${option}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.guide")}
            </span>
            <select
              name="departure-guide"
              value={guideId}
              onChange={(event) => setGuideId(event.target.value)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              <option value="">{t("edit.noGuide")}</option>
              {options.guides.map((guide) => (
                <option key={guide.id} value={guide.id}>
                  {guide.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.price")}
            </span>
            <input
              name="departure-price"
              type="number"
              min={0}
              step="1"
              value={priceInput}
              onChange={(event) => setPriceInput(event.target.value)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
            <span className="font-sans text-[11px] text-muted-foreground">{t("edit.priceHint")}</span>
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
