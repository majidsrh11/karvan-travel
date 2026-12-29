"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { BOOKING_STATUS_ORDER } from "@/lib/mock/booking-status";
import type { BookingStatus } from "@/lib/schemas";
import type {
  AdminBookingAttachment,
  AdminBookingDetail,
  AdminBookingOptions,
  AdminBookingPatch,
} from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";
import { EmptyState, ErrorPanel, LoadingPanel, PageHeader, Panel, useAdminQuery } from "../ui";
import { money } from "./shared";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface ChangeRow {
  key: string;
  before: string;
  after: string;
}

export function BookingEditView() {
  const t = useTranslations("admin.bookings");
  const params = useParams<{ ref: string }>();
  const ref = typeof params?.ref === "string" ? decodeURIComponent(params.ref) : "";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<{ detail: AdminBookingDetail; options: AdminBookingOptions } | null>(
    async () => {
      if (!hydrated || !ref) return null;
      const [detail, options] = await Promise.all([
        api.admin.bookings.byRef(ref),
        api.admin.bookings.options(),
      ]);
      if (!detail) return null;
      return { detail, options };
    },
    [hydrated, ref],
  );

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading) return <LoadingPanel />;
  if (!query.data) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title={t("notFound")} lede={t("notFoundLede")} />
        <p className="mt-4 text-center">
          <Link href="/admin/bookings" className="font-sans text-sm text-primary hover:underline">
            {t("actions.back")}
          </Link>
        </p>
      </div>
    );
  }

  return <EditForm detail={query.data.detail} options={query.data.options} />;
}

function EditForm({
  detail,
  options,
}: {
  detail: AdminBookingDetail;
  options: AdminBookingOptions;
}) {
  const t = useTranslations("admin.bookings");
  const locale = useLocale();
  const router = useRouter();

  const row = detail.row;
  const tourOptions = options.tours.find((tour) => tour.id === row.tourId);
  const departures = tourOptions
    ? tourOptions.departures.filter(
        (departure) => departure.startDate >= options.today || departure.id === row.departureId,
      )
    : [];

  const [status, setStatus] = React.useState<BookingStatus>(row.status);
  const [departureId, setDepartureId] = React.useState(row.departureId ?? "");
  const [adults, setAdults] = React.useState(row.adults);
  const [children, setChildren] = React.useState(row.children);
  const [infants, setInfants] = React.useState(row.infants);
  const [totalInput, setTotalInput] = React.useState(String(row.totalCents / 100));
  const [notes, setNotes] = React.useState(row.notes);
  const [attachments, setAttachments] = React.useState<AdminBookingAttachment[]>(row.attachments);
  const [attachmentName, setAttachmentName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  const totalCents = Math.max(0, Math.round((Number(totalInput) || 0) * 100));

  const changes: ChangeRow[] = [];
  if (status !== row.status) {
    changes.push({
      key: "status",
      before: t(`status.${row.status}`),
      after: t(`status.${status}`),
    });
  }
  if ((departureId || null) !== row.departureId) {
    const nextDeparture = departures.find((departure) => departure.id === departureId);
    changes.push({
      key: "departure",
      before: detail.departure ? formatDate(detail.departure.startDate, locale) : t("columns.noDeparture"),
      after: nextDeparture ? formatDate(nextDeparture.startDate, locale) : t("columns.noDeparture"),
    });
  }
  if (adults !== row.adults) {
    changes.push({ key: "adults", before: String(row.adults), after: String(adults) });
  }
  if (children !== row.children) {
    changes.push({ key: "children", before: String(row.children), after: String(children) });
  }
  if (infants !== row.infants) {
    changes.push({ key: "infants", before: String(row.infants), after: String(infants) });
  }
  if (totalCents !== row.totalCents) {
    changes.push({
      key: "total",
      before: money(row.totalCents, locale),
      after: money(totalCents, locale),
    });
  }
  if (notes !== row.notes) {
    changes.push({ key: "notes", before: row.notes || "—", after: notes || "—" });
  }
  if (JSON.stringify(attachments) !== JSON.stringify(row.attachments)) {
    changes.push({
      key: "attachments",
      before: String(row.attachments.length),
      after: String(attachments.length),
    });
  }

  function addAttachment() {
    const name = attachmentName.trim();
    if (!name) return;
    setAttachments((current) => [
      ...current,
      {
        id: `att-local-${Date.now().toString(36)}`,
        name,
        sizeKb: Math.max(1, Math.round(name.length * 4)),
      },
    ]);
    setAttachmentName("");
  }

  async function save() {
    if (saving || changes.length === 0) return;
    if (totalCents < row.paidCents) {
      setError("totalBelowPaid");
      return;
    }
    if (totalCents <= 0) {
      setError("totalZero");
      return;
    }
    setError(null);
    const patch: AdminBookingPatch = {};
    if (status !== row.status) patch.status = status;
    if ((departureId || null) !== row.departureId) patch.departureId = departureId || null;
    if (adults !== row.adults) patch.adults = adults;
    if (children !== row.children) patch.children = children;
    if (infants !== row.infants) patch.infants = infants;
    if (totalCents !== row.totalCents) patch.totalCents = totalCents;
    if (notes !== row.notes) patch.notes = notes;
    if (JSON.stringify(attachments) !== JSON.stringify(row.attachments)) {
      patch.attachments = attachments;
    }

    setSaving(true);
    setFailed(false);
    try {
      await api.admin.bookings.update(row.ref, patch);
      router.push(`/admin/bookings/${row.ref}`);
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t("edit.title", { ref: row.ref })}
        lede={t("edit.lede")}
        action={
          <Link
            href={`/admin/bookings/${row.ref}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("actions.back")}
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title={t("edit.fields")} bodyClassName="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-sans text-xs font-medium text-muted-foreground">
                {t("edit.field.status")}
              </span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as BookingStatus)}
                className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
              >
                {BOOKING_STATUS_ORDER.map((option) => (
                  <option key={option} value={option}>
                    {t(`status.${option}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-sans text-xs font-medium text-muted-foreground">
                {t("edit.field.departure")}
              </span>
              <select
                value={departureId}
                onChange={(event) => setDepartureId(event.target.value)}
                className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
              >
                <option value="">{t("columns.noDeparture")}</option>
                {departures.map((departure) => (
                  <option key={departure.id} value={departure.id}>
                    {formatDate(departure.startDate, locale)} · {departure.sold}/{departure.capacity}
                  </option>
                ))}
              </select>
            </label>

            {[
              { key: "adults", value: adults, min: 1, set: setAdults },
              { key: "children", value: children, min: 0, set: setChildren },
              { key: "infants", value: infants, min: 0, set: setInfants },
            ].map((field) => (
              <label key={field.key} className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {t(`edit.field.${field.key}`)}
                </span>
                <input
                  type="number"
                  min={field.min}
                  value={field.value}
                  onChange={(event) =>
                    field.set(Math.max(field.min, Math.floor(Number(event.target.value) || 0)))
                  }
                  className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                />
              </label>
            ))}

            <label className="flex flex-col gap-1">
              <span className="font-sans text-xs font-medium text-muted-foreground">
                {t("edit.field.total")}
              </span>
              <span className="flex min-h-10 items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background px-2.5">
                <span className="font-sans text-xs text-muted-foreground">$</span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={totalInput}
                  onChange={(event) => setTotalInput(event.target.value)}
                  className="min-h-9 w-full bg-transparent font-sans text-sm tabular focus-visible:outline-none"
                />
              </span>
            </label>
          </div>

          <p className="font-sans text-[11px] text-muted-foreground">
            {t("edit.paidNote", { amount: money(row.paidCents, locale) })}
          </p>

          <div className="flex flex-col gap-3 border-t border-border pt-3">
            <label className="flex flex-col gap-1">
              <span className="font-sans text-xs font-medium text-muted-foreground">
                {t("edit.field.notes")}
              </span>
              <textarea
                name="booking-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                placeholder={t("edit.notesPlaceholder")}
                className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="font-sans text-xs font-medium text-muted-foreground">
                {t("edit.field.attachments")}
              </span>
              {attachments.length > 0 ? (
                <ul className="flex flex-col gap-1">
                  {attachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border px-2.5 py-1.5 font-sans text-xs"
                    >
                      <span className="min-w-0 truncate">{attachment.name}</span>
                      <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                        <span className="tabular">{attachment.sizeKb} KB</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((current) =>
                              current.filter((item) => item.id !== attachment.id),
                            )
                          }
                          aria-label={`${t("edit.attachmentRemove")} ${attachment.name}`}
                          className="rounded-full px-1.5 text-muted-foreground hover:text-destructive"
                        >
                          ×
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  name="booking-attachment"
                  value={attachmentName}
                  onChange={(event) => setAttachmentName(event.target.value)}
                  placeholder={t("edit.attachmentName")}
                  className="min-h-9 flex-1 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                />
                <button
                  type="button"
                  onClick={addAttachment}
                  disabled={!attachmentName.trim()}
                  className="min-h-9 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted disabled:opacity-45"
                >
                  {t("edit.attachmentAdd")}
                </button>
              </div>
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
              {t(`edit.errors.${error}`)}
            </p>
          ) : null}
          {failed ? (
            <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
              {t("edit.failed")}
            </p>
          ) : null}
        </Panel>

        <Panel title={t("edit.changes")} bodyClassName="flex flex-col gap-3">
          {changes.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("edit.noChanges")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {changes.map((change) => (
                <li
                  key={change.key}
                  className="rounded-[var(--radius-control)] border border-border bg-muted/30 p-2.5"
                >
                  <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t(`edit.field.${change.key}`)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 font-sans text-sm">
                    <span className="text-muted-foreground line-through">{change.before}</span>
                    <span aria-hidden="true">→</span>
                    <span className="font-medium">{change.after}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => void save()}
            disabled={changes.length === 0 || saving}
            className={cn(
              "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
              (changes.length === 0 || saving) && "opacity-45",
            )}
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? t("edit.saving") : t("edit.save")}
          </button>
          <p className="font-sans text-[11px] text-muted-foreground">{t("edit.hint")}</p>
        </Panel>
      </div>
    </>
  );
}
