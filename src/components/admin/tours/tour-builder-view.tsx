"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import type { AdminTourCreateInput, AdminTourDetail } from "@/lib/schemas/admin";
import type { Destination, Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";
import {
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";
import { subscribeNoop, getClientSnapshot, getServerSnapshot } from "./shared";

const DRAFT_KEY = "karvan:tour-draft:new";

interface DraftDay {
  titleEn: string;
  titleFa: string;
  descriptionEn: string;
  descriptionFa: string;
  meals: string[];
}

interface DraftDeparture {
  date: string;
  capacity: number;
  threshold: number;
}

interface Draft {
  titleEn: string;
  titleFa: string;
  summaryEn: string;
  summaryFa: string;
  destinationId: string;
  style: string;
  groupType: string;
  activityLevel: number;
  durationDays: number;
  maxTravelers: number;
  signature: boolean;
  gallery: { slot: string; altEn: string; altFa: string }[];
  videoUrl: string;
  itinerary: DraftDay[];
  basePrice: string;
  childPercent: number;
  infantPercent: number;
  singleSupplement: string;
  discountPercent: number;
  depositPercent: number;
  departures: DraftDeparture[];
  inclusions: string;
  exclusions: string;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
}

const emptyDraft = (): Draft => ({
  titleEn: "",
  titleFa: "",
  summaryEn: "",
  summaryFa: "",
  destinationId: "",
  style: "cultural",
  groupType: "small-group",
  activityLevel: 2,
  durationDays: 5,
  maxTravelers: 12,
  signature: false,
  gallery: [],
  videoUrl: "",
  itinerary: [{ titleEn: "", titleFa: "", descriptionEn: "", descriptionFa: "", meals: [] }],
  basePrice: "",
  childPercent: 65,
  infantPercent: 15,
  singleSupplement: "",
  discountPercent: 0,
  depositPercent: 20,
  departures: [],
  inclusions: "",
  exclusions: "",
  seoTitle: "",
  seoDescription: "",
  published: false,
});

const STEPS = [
  "basics",
  "media",
  "itinerary",
  "pricing",
  "departures",
  "inclusions",
  "seo",
  "review",
] as const;

function readDraft(): Draft {
  if (typeof window === "undefined") return emptyDraft();
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return emptyDraft();
    return { ...emptyDraft(), ...(JSON.parse(raw) as Partial<Draft>) };
  } catch {
    return emptyDraft();
  }
}

function writeDraft(draft: Draft) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

function draftFromTour(tour: Tour): Draft {
  return {
    titleEn: tour.title.en,
    titleFa: tour.title.fa,
    summaryEn: tour.summary.en,
    summaryFa: tour.summary.fa,
    destinationId: tour.destinationId,
    style: tour.style,
    groupType: tour.groupType,
    activityLevel: tour.activityLevel,
    durationDays: tour.durationDays,
    maxTravelers: tour.maxTravelersPerBooking,
    signature: tour.signature,
    gallery: tour.images.map((slot) => ({ slot, altEn: "", altFa: "" })),
    videoUrl: "",
    itinerary: tour.itinerary.map((day) => ({
      titleEn: day.title.en,
      titleFa: day.title.fa,
      descriptionEn: day.description.en,
      descriptionFa: day.description.fa,
      meals: day.meals,
    })),
    basePrice: String(tour.basePriceCents / 100),
    childPercent: tour.childPercent,
    infantPercent: tour.infantPercent,
    singleSupplement: String(tour.singleSupplementCents / 100),
    discountPercent: tour.discountPercent,
    depositPercent: tour.depositPercent,
    departures: [],
    inclusions: tour.inclusions.map((item) => item.en).join("\n"),
    exclusions: tour.exclusions.map((item) => item.en).join("\n"),
    seoTitle: tour.title.en,
    seoDescription: tour.summary.en,
    published: tour.published,
  };
}

function inputToCents(value: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function TourBuilderView({ mode }: { mode: "new" | "edit" }) {
  const params = useParams<{ id: string }>();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const isEdit = mode === "edit";
  const editId = isEdit && typeof params?.id === "string" ? decodeURIComponent(params.id) : null;

  // For edit mode, load the tour.
  const detailQuery = useAdminQuery<AdminTourDetail | null>(async () => {
    if (!hydrated || !isEdit || !editId) return null;
    return api.admin.tours.byId(editId);
  }, [hydrated, isEdit, editId]);

  if (!hydrated) return <LoadingPanel />;
  if (isEdit && detailQuery.loading) return <LoadingPanel />;
  if (isEdit && detailQuery.error) return <ErrorPanel onRetry={detailQuery.reload} />;

  const initialDraft =
    isEdit && detailQuery.data ? draftFromTour(detailQuery.data.tour) : isEdit ? emptyDraft() : readDraft();

  return (
    <TourBuilderForm
      key={isEdit ? editId ?? "edit" : "new"}
      mode={mode}
      initial={initialDraft}
      editId={editId}
    />
  );
}

function TourBuilderForm({
  mode,
  initial,
  editId,
}: {
  mode: "new" | "edit";
  initial: Draft;
  editId: string | null;
}) {
  const t = useTranslations("admin.tours");
  const locale = useLocale();
  const router = useRouter();

  const [step, setStep] = React.useState(0);
  const [draft, setDraft] = React.useState<Draft>(initial);
  const [destinations, setDestinations] = React.useState<Destination[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  // Load destinations.
  React.useEffect(() => {
    let active = true;
    api.destinations
      .list()
      .then((rows) => {
        if (active) setDestinations(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Autosave (new mode only).
  React.useEffect(() => {
    if (mode === "new") writeDraft(draft);
  }, [draft, mode]);

  function updateDraft(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  const destination = destinations.find((item) => item.id === draft.destinationId);

  function validateStep(index: number): string | null {
    const key = STEPS[index]!;
    if (key === "basics") {
      if (!draft.titleEn.trim()) return "title";
      if (!draft.destinationId) return "destination";
      if (draft.durationDays < 1) return "duration";
    }
    if (key === "itinerary") {
      if (draft.itinerary.length === 0) return "itineraryEmpty";
      if (!draft.itinerary[0]?.titleEn.trim()) return "itineraryTitle";
    }
    if (key === "pricing") {
      if (!draft.basePrice.trim() || Number(draft.basePrice) <= 0) return "price";
    }
    return null;
  }

  function goNext() {
    const issue = validateStep(step);
    if (issue) {
      setError(issue);
      return;
    }
    setError(null);
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  async function submit() {
    if (submitting) return;
    const issue = validateStep(0) ?? validateStep(2) ?? validateStep(3);
    if (issue) {
      setError(issue);
      return;
    }
    const titleEn = draft.titleEn.trim();
    const titleFa = draft.titleFa.trim() || titleEn;
    const summaryEn = draft.summaryEn.trim() || titleEn;
    const summaryFa = draft.summaryFa.trim() || titleFa;
    const input: AdminTourCreateInput = {
      titleEn,
      titleFa,
      summaryEn,
      summaryFa,
      destinationId: draft.destinationId,
      style: draft.style as Tour["style"],
      groupType: draft.groupType as Tour["groupType"],
      activityLevel: draft.activityLevel,
      durationDays: draft.durationDays,
      basePriceCents: inputToCents(draft.basePrice),
      childPercent: draft.childPercent,
      infantPercent: draft.infantPercent,
      singleSupplementCents: inputToCents(draft.singleSupplement),
      discountPercent: draft.discountPercent,
      depositPercent: draft.depositPercent,
      maxTravelersPerBooking: draft.maxTravelers,
      signature: draft.signature,
      published: draft.published,
      highlights: [],
      inclusions: draft.inclusions
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      exclusions: draft.exclusions
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      itinerary: draft.itinerary.map((day) => ({
        titleEn: day.titleEn.trim() || "Day",
        titleFa: day.titleFa.trim() || day.titleEn.trim() || "روز",
        descriptionEn: day.descriptionEn.trim(),
        descriptionFa: day.descriptionFa.trim(),
      })),
    };

    setSubmitting(true);
    setFailed(false);
    try {
      if (mode === "new") {
        const tour = await api.admin.tours.create(input);
        window.localStorage.removeItem(DRAFT_KEY);
        router.push(`/admin/tours/${tour.id}`);
      } else if (editId) {
        await api.admin.tours.update(editId, {
          title: { en: titleEn, fa: titleFa },
          summary: { en: summaryEn, fa: summaryFa },
          basePriceCents: inputToCents(draft.basePrice),
          published: draft.published,
          signature: draft.signature,
          discountPercent: draft.discountPercent,
        });
        router.push(`/admin/tours/${editId}`);
      }
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  }

  const missingItems: string[] = [];
  if (!draft.titleEn.trim()) missingItems.push(t("review.missingTitle"));
  if (!draft.destinationId) missingItems.push(t("review.missingDestination"));
  if (draft.itinerary.length === 0 || !draft.itinerary[0]?.titleEn.trim())
    missingItems.push(t("review.missingItinerary"));
  if (!draft.basePrice.trim() || Number(draft.basePrice) <= 0) missingItems.push(t("review.missingPrice"));
  if (draft.gallery.length === 0) missingItems.push(t("review.missingImages"));

  const activeStep = STEPS[step]!;

  return (
    <>
      <PageHeader
        title={mode === "new" ? t("wizard.title") : t("wizard.editTitle")}
        lede={mode === "new" ? t("wizard.lede") : t("wizard.editLede")}
        action={
          <Link
            href={mode === "new" ? "/admin/tours" : `/admin/tours/${editId}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            {t("actions.back")}
          </Link>
        }
      />

      <ol className="mb-4 flex flex-wrap items-center gap-2" aria-label={t("wizard.stepsLabel")}>
        {STEPS.map((key, index) => (
          <li key={key} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (index < step) setStep(index);
              }}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-sans text-xs font-semibold",
                index === step
                  ? "bg-primary text-primary-foreground"
                  : index < step
                    ? "bg-primary-soft text-primary"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {index < step ? <Check className="size-3.5" aria-hidden="true" /> : <span className="tabular">{index + 1}</span>}
              {t(`wizard.steps.${key}`)}
            </button>
            {index < STEPS.length - 1 ? <span className="h-px w-4 bg-border" aria-hidden="true" /> : null}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel bodyClassName="flex flex-col gap-4">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("wizard.stepOf", { current: step + 1, total: STEPS.length })}
          </p>

          {activeStep === "basics" ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.titleEn")}</span>
                  <input
                    value={draft.titleEn}
                    onChange={(e) => updateDraft({ titleEn: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.titleFa")}</span>
                  <input
                    value={draft.titleFa}
                    onChange={(e) => updateDraft({ titleFa: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.summaryEn")}</span>
                  <textarea
                    value={draft.summaryEn}
                    onChange={(e) => updateDraft({ summaryEn: e.target.value })}
                    rows={3}
                    className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.summaryFa")}</span>
                  <textarea
                    value={draft.summaryFa}
                    onChange={(e) => updateDraft({ summaryFa: e.target.value })}
                    rows={3}
                    className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.destination")}</span>
                  <select
                    value={draft.destinationId}
                    onChange={(e) => updateDraft({ destinationId: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    <option value="">{t("wizard.anyDestination")}</option>
                    {destinations.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name[locale === "fa" ? "fa" : "en"]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.style")}</span>
                  <select
                    value={draft.style}
                    onChange={(e) => updateDraft({ style: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    {["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.groupType")}</span>
                  <select
                    value={draft.groupType}
                    onChange={(e) => updateDraft({ groupType: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                  >
                    <option value="small-group">small-group</option>
                    <option value="private">private</option>
                    <option value="family">family</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.activityLevel")}</span>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={draft.activityLevel}
                    onChange={(e) => updateDraft({ activityLevel: Math.max(1, Math.min(5, Number(e.target.value) || 1)) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.durationDays")}</span>
                  <input
                    type="number"
                    min={1}
                    value={draft.durationDays}
                    onChange={(e) => updateDraft({ durationDays: Math.max(1, Number(e.target.value) || 1) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.maxTravelers")}</span>
                  <input
                    type="number"
                    min={1}
                    value={draft.maxTravelers}
                    onChange={(e) => updateDraft({ maxTravelers: Math.max(1, Number(e.target.value) || 1) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    checked={draft.signature}
                    onChange={(e) => updateDraft({ signature: e.target.checked })}
                    className="accent-[var(--primary)]"
                  />
                  <span className="font-sans text-xs font-medium">{t("wizard.signature")}</span>
                </label>
              </div>
            </div>
          ) : null}

          {activeStep === "media" ? (
            <div className="flex flex-col gap-3">
              <p className="font-sans text-xs text-muted-foreground">{t("wizard.mediaHint")}</p>
              <div className="flex flex-wrap gap-2">
                {["cover", "gallery-1", "gallery-2", "gallery-3"].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      if (draft.gallery.some((item) => item.slot === slot)) return;
                      updateDraft({ gallery: [...draft.gallery, { slot, altEn: "", altFa: "" }] });
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                  >
                    <ImageIcon className="size-3.5" aria-hidden="true" />
                    {slot}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                {draft.gallery.map((item, index) => (
                  <div key={item.slot} className="rounded-[var(--radius-control)] border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-xs font-semibold">{item.slot}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (index === 0) return;
                            const next = [...draft.gallery];
                            [next[index - 1], next[index]] = [next[index], next[index - 1]];
                            updateDraft({ gallery: next });
                          }}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                          aria-label="up"
                        >
                          <ChevronUp className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (index === draft.gallery.length - 1) return;
                            const next = [...draft.gallery];
                            [next[index + 1], next[index]] = [next[index], next[index + 1]];
                            updateDraft({ gallery: next });
                          }}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                          aria-label="down"
                        >
                          <ChevronDown className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({ gallery: draft.gallery.filter((g) => g.slot !== item.slot) })
                          }
                          className="inline-flex size-7 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
                          aria-label="remove"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        value={item.altEn}
                        onChange={(e) => {
                          const next = [...draft.gallery];
                          next[index] = { ...next[index]!, altEn: e.target.value };
                          updateDraft({ gallery: next });
                        }}
                        placeholder={t("wizard.altEn")}
                        className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-xs"
                      />
                      <input
                        value={item.altFa}
                        onChange={(e) => {
                          const next = [...draft.gallery];
                          next[index] = { ...next[index]!, altFa: e.target.value };
                          updateDraft({ gallery: next });
                        }}
                        placeholder={t("wizard.altFa")}
                        className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium">{t("wizard.videoUrl")}</span>
                <input
                  value={draft.videoUrl}
                  onChange={(e) => updateDraft({ videoUrl: e.target.value })}
                  placeholder="https://…"
                  className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                />
              </label>
            </div>
          ) : null}

          {activeStep === "itinerary" ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="font-sans text-xs text-muted-foreground">{t("wizard.itineraryHint")}</p>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft({
                      itinerary: [
                        ...draft.itinerary,
                        { titleEn: "", titleFa: "", descriptionEn: "", descriptionFa: "", meals: [] },
                      ],
                    })
                  }
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {t("wizard.addDay")}
                </button>
              </div>
              <div className="flex flex-col gap-3">
                {draft.itinerary.map((day, index) => (
                  <div key={index} className="rounded-[var(--radius-control)] border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-xs font-semibold">
                        {t("wizard.day", { n: index + 1 })}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (index === 0) return;
                            const next = [...draft.itinerary];
                            [next[index - 1], next[index]] = [next[index], next[index - 1]];
                            updateDraft({ itinerary: next });
                          }}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                          aria-label="up"
                        >
                          <ChevronUp className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (index === draft.itinerary.length - 1) return;
                            const next = [...draft.itinerary];
                            [next[index + 1], next[index]] = [next[index], next[index + 1]];
                            updateDraft({ itinerary: next });
                          }}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                          aria-label="down"
                        >
                          <ChevronDown className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              itinerary:
                                draft.itinerary.length <= 1
                                  ? draft.itinerary
                                  : draft.itinerary.filter((_, i) => i !== index),
                            })
                          }
                          disabled={draft.itinerary.length <= 1}
                          className="inline-flex size-7 items-center justify-center rounded-full text-destructive hover:bg-destructive/10 disabled:opacity-45"
                          aria-label="remove"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        value={day.titleEn}
                        onChange={(e) => {
                          const next = [...draft.itinerary];
                          next[index] = { ...next[index]!, titleEn: e.target.value };
                          updateDraft({ itinerary: next });
                        }}
                        placeholder={t("wizard.dayTitleEn")}
                        className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                      />
                      <input
                        value={day.titleFa}
                        onChange={(e) => {
                          const next = [...draft.itinerary];
                          next[index] = { ...next[index]!, titleFa: e.target.value };
                          updateDraft({ itinerary: next });
                        }}
                        placeholder={t("wizard.dayTitleFa")}
                        className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <textarea
                        value={day.descriptionEn}
                        onChange={(e) => {
                          const next = [...draft.itinerary];
                          next[index] = { ...next[index]!, descriptionEn: e.target.value };
                          updateDraft({ itinerary: next });
                        }}
                        placeholder={t("wizard.dayDescEn")}
                        rows={2}
                        className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                      />
                      <textarea
                        value={day.descriptionFa}
                        onChange={(e) => {
                          const next = [...draft.itinerary];
                          next[index] = { ...next[index]!, descriptionFa: e.target.value };
                          updateDraft({ itinerary: next });
                        }}
                        placeholder={t("wizard.dayDescFa")}
                        rows={2}
                        className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {["breakfast", "lunch", "dinner"].map((meal) => (
                        <label key={meal} className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={day.meals.includes(meal)}
                            onChange={(e) => {
                              const next = [...draft.itinerary];
                              const meals = e.target.checked
                                ? [...next[index]!.meals, meal]
                                : next[index]!.meals.filter((m) => m !== meal);
                              next[index] = { ...next[index]!, meals };
                              updateDraft({ itinerary: next });
                            }}
                            className="accent-[var(--primary)]"
                          />
                          <span className="font-sans text-xs">{meal}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const copy = { ...day };
                          const next = [...draft.itinerary];
                          next.splice(index + 1, 0, copy);
                          updateDraft({ itinerary: next });
                        }}
                        className="inline-flex min-h-7 items-center gap-1 rounded-full border border-border px-2.5 font-sans text-[11px] font-semibold hover:bg-muted"
                      >
                        <Copy className="size-3" aria-hidden="true" />
                        {t("wizard.duplicateDay")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeStep === "pricing" ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.basePrice")}</span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={draft.basePrice}
                    onChange={(e) => updateDraft({ basePrice: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.childPercent")}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.childPercent}
                    onChange={(e) => updateDraft({ childPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.infantPercent")}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.infantPercent}
                    onChange={(e) => updateDraft({ infantPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.singleSupplement")}</span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={draft.singleSupplement}
                    onChange={(e) => updateDraft({ singleSupplement: e.target.value })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.discountPercent")}</span>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={draft.discountPercent}
                    onChange={(e) => updateDraft({ discountPercent: Math.max(0, Math.min(90, Number(e.target.value) || 0)) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-sans text-xs font-medium">{t("wizard.depositPercent")}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.depositPercent}
                    onChange={(e) => updateDraft({ depositPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                    className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                  />
                </label>
              </div>
              <p className="font-sans text-xs text-muted-foreground">
                {t("wizard.pricePreview", {
                  amount: formatPrice(inputToCents(draft.basePrice), { locale, currency: "USD" }),
                })}
              </p>
            </div>
          ) : null}

          {activeStep === "departures" ? (
            <div className="flex flex-col gap-3">
              <p className="font-sans text-xs text-muted-foreground">{t("wizard.departuresHint")}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateDraft({
                      departures: [
                        ...draft.departures,
                        { date: "", capacity: 12, threshold: 4 },
                      ],
                    })
                  }
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {t("wizard.addDeparture")}
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {draft.departures.map((dep, index) => (
                  <div key={index} className="grid grid-cols-1 gap-2 rounded-[var(--radius-control)] border border-border p-3 sm:grid-cols-4">
                    <input
                      type="date"
                      value={dep.date}
                      onChange={(e) => {
                        const next = [...draft.departures];
                        next[index] = { ...next[index]!, date: e.target.value };
                        updateDraft({ departures: next });
                      }}
                      className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder={t("wizard.capacity")}
                      value={dep.capacity}
                      onChange={(e) => {
                        const next = [...draft.departures];
                        next[index] = { ...next[index]!, capacity: Math.max(1, Number(e.target.value) || 1) };
                        updateDraft({ departures: next });
                      }}
                      className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder={t("wizard.threshold")}
                      value={dep.threshold}
                      onChange={(e) => {
                        const next = [...draft.departures];
                        next[index] = { ...next[index]!, threshold: Math.max(0, Number(e.target.value) || 0) };
                        updateDraft({ departures: next });
                      }}
                      className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm tabular"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({ departures: draft.departures.filter((_, i) => i !== index) })
                      }
                      className="inline-flex min-h-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                      aria-label="remove"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeStep === "inclusions" ? (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium">{t("wizard.inclusions")}</span>
                <textarea
                  value={draft.inclusions}
                  onChange={(e) => updateDraft({ inclusions: e.target.value })}
                  rows={6}
                  placeholder={t("wizard.onePerLine")}
                  className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium">{t("wizard.exclusions")}</span>
                <textarea
                  value={draft.exclusions}
                  onChange={(e) => updateDraft({ exclusions: e.target.value })}
                  rows={6}
                  placeholder={t("wizard.onePerLine")}
                  className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                />
              </label>
            </div>
          ) : null}

          {activeStep === "seo" ? (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium">
                  {t("wizard.seoTitle")} ({draft.seoTitle.length}/60)
                </span>
                <input
                  value={draft.seoTitle}
                  onChange={(e) => updateDraft({ seoTitle: e.target.value })}
                  className="min-h-10 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-sans text-xs font-medium">
                  {t("wizard.seoDescription")} ({draft.seoDescription.length}/160)
                </span>
                <textarea
                  value={draft.seoDescription}
                  onChange={(e) => updateDraft({ seoDescription: e.target.value })}
                  rows={3}
                  className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-2 font-sans text-sm"
                />
              </label>
              <div className="rounded-[var(--radius-control)] border border-border bg-muted/30 p-3">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("wizard.ogPreview")}
                </p>
                <p className="mt-1 font-sans text-sm font-semibold">{draft.seoTitle || draft.titleEn || "—"}</p>
                <p className="mt-0.5 font-sans text-xs text-muted-foreground">
                  {draft.seoDescription || draft.summaryEn || "—"}
                </p>
              </div>
            </div>
          ) : null}

          {activeStep === "review" ? (
            <div className="flex flex-col gap-3">
              <div>
                <p className="font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("wizard.checklist")}
                </p>
                {missingItems.length === 0 ? (
                  <p className="mt-1 font-sans text-sm text-success">{t("wizard.allGood")}</p>
                ) : (
                  <ul className="mt-1 flex flex-col gap-1">
                    {missingItems.map((item) => (
                      <li key={item} className="font-sans text-xs text-warning">
                        • {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => updateDraft({ published: e.target.checked })}
                  className="accent-[var(--primary)]"
                />
                <span className="font-sans text-xs font-medium">{t("wizard.publishNow")}</span>
              </label>
              <p className="font-sans text-xs text-muted-foreground">{t("wizard.reviewHint")}</p>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
              {t(`wizard.errors.${error}`)}
            </p>
          ) : null}
          {failed ? (
            <p role="alert" className="rounded-[var(--radius-control)] bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive">
              {t("wizard.failed")}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((current) => Math.max(0, current - 1));
              }}
              disabled={step === 0}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted disabled:opacity-45"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              {t("wizard.back")}
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                {t("wizard.next")}
                <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submit()}
                disabled={submitting}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                <Check className="size-4" aria-hidden="true" />
                {submitting ? t("wizard.creating") : t("wizard.create")}
              </button>
            )}
          </div>
        </Panel>

        <Panel title={t("wizard.preview")} bodyClassName="flex flex-col gap-3">
          <div className="rounded-[var(--radius-card)] border border-border bg-muted/30 p-3">
            <p className="font-display text-lg leading-tight">{draft.titleEn || t("wizard.untitled")}</p>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              {draft.summaryEn || "—"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 font-sans text-[11px] text-muted-foreground">
              <span>{draft.style}</span>
              <span>·</span>
              <span>{draft.durationDays} {t("columns.days")}</span>
              <span>·</span>
              <span>{destination?.name[locale === "fa" ? "fa" : "en"] ?? "—"}</span>
            </div>
            <p className="mt-2 font-display text-xl tabular">
              {formatPrice(inputToCents(draft.basePrice), { locale, currency: "USD" })}
            </p>
          </div>
          <p className="font-sans text-[11px] text-muted-foreground">
            {t("wizard.previewHint")}
          </p>
        </Panel>
      </div>
    </>
  );
}

export default TourBuilderView;
