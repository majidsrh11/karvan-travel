"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api/client";
import type { DepartureStatus } from "@/lib/schemas";
import type { AdminDepartureOptions } from "@/lib/schemas/admin";
import { ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";

const STATUSES: DepartureStatus[] = [
  "guaranteed",
  "few-seats",
  "sold-out",
  "waitlist",
  "on-request",
];

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function DepartureCreateView() {
  const t = useTranslations("admin.departures");
  const router = useRouter();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<AdminDepartureOptions | null>(async () => {
    if (!hydrated) return null;
    return api.admin.departures.options();
  }, [hydrated]);

  const [tourId, setTourId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [capacity, setCapacity] = React.useState("12");
  const [status, setStatus] = React.useState<DepartureStatus>("on-request");
  const [guideId, setGuideId] = React.useState("");
  const [priceInput, setPriceInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;
  const options = query.data;
  const selectedTour = options.tours.find((tour) => tour.id === tourId) ?? options.tours[0];
  const effectiveTourId = tourId || selectedTour?.id || "";
  const effectiveStart = startDate || addDays(options.today, 30);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !effectiveTourId) return;
    setBusy(true);
    setFailed(false);
    try {
      const created = await api.admin.departures.create({
        tourId: effectiveTourId,
        startDate: effectiveStart,
        capacity: Math.max(1, Math.round(Number(capacity) || 12)),
        status,
        guideId: guideId || null,
        priceCents:
          priceInput.trim() === ""
            ? null
            : Math.max(0, Math.round(Number(priceInput) * 100)),
      });
      router.push(`/admin/departures/${created.id}`);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t("create.title")}
        lede={t("create.lede")}
        action={
          <Link
            href="/admin/departures"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("actions.back")}
          </Link>
        }
      />
      <Panel bodyClassName="flex flex-col gap-3">
        <form onSubmit={submit} className="flex max-w-lg flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("create.tour")}
            </span>
            <select
              name="departure-tour"
              value={effectiveTourId}
              onChange={(event) => setTourId(event.target.value)}
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2 font-sans text-sm"
            >
              {options.tours.map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.title.en}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[11px] font-semibold text-muted-foreground">
              {t("edit.startDate")}
            </span>
            <input
              name="departure-start-date"
              type="date"
              value={effectiveStart}
              onChange={(event) => setStartDate(event.target.value)}
              required
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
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
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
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
          <label className="flex flex-col gap-1">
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
              className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
            />
            <span className="font-sans text-[11px] text-muted-foreground">{t("edit.priceHint")}</span>
          </label>
          {failed ? (
            <p role="alert" className="font-sans text-xs text-destructive">
              {t("create.failed")}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="min-h-9 w-fit rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
            >
              {busy ? t("create.submitting") : t("create.submit")}
            </button>
            <Link
              href="/admin/departures"
              className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              {t("create.cancel")}
            </Link>
          </div>
        </form>
      </Panel>
    </>
  );
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
