"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ImagePlus, MessageSquare, Pencil, Star, Trash2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/toggle";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  PillTabs,
  Select,
  StarRating,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";
import type { Booking, Review } from "@/lib/schemas";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface ComposerState {
  bookingId: string | null;
  tourId: string;
  reviewId: string | null;
  rating: number;
  guide: number;
  accommodation: number;
  value: number;
  itinerary: number;
  title: string;
  body: string;
  photos: string[];
  travelerType: "solo" | "couple" | "family" | "friends";
  anonymous: boolean;
}

export function ReviewsView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [tab, setTab] = React.useState<"to-review" | "published">("to-review");
  const [composer, setComposer] = React.useState<ComposerState | null>(null);
  const [composerError, setComposerError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [bookings, toursPage, mine] = await Promise.all([
      api.bookings.list(ACCOUNT_CUSTOMER_ID),
      api.tours.list({ pageSize: 100 }),
      api.reviews.mine(ACCOUNT_CUSTOMER_ID),
    ]);
    return { bookings, tours: toursPage.items, mine };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { bookings, tours, mine } = query.data;
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));
  const completed: Booking[] = bookings.filter((booking) => booking.status === "completed");
  const reviewedBookingIds = new Set(mine.map((review) => review.bookingId).filter(Boolean));
  const toReview = completed.filter((booking) => !reviewedBookingIds.has(booking.id));

  function openComposer(booking: Booking) {
    setComposerError(null);
    setComposer({
      bookingId: booking.id,
      tourId: booking.tourId,
      reviewId: null,
      rating: 5,
      guide: 5,
      accommodation: 5,
      value: 4,
      itinerary: 5,
      title: "",
      body: "",
      photos: [],
      travelerType: "couple",
      anonymous: false,
    });
  }

  function openEdit(review: Review) {
    setComposerError(null);
    setComposer({
      bookingId: review.bookingId,
      tourId: review.tourId,
      reviewId: review.id,
      rating: Math.round(review.rating),
      guide: Math.round(review.categories.guide),
      accommodation: Math.round(review.categories.accommodation),
      value: Math.round(review.categories.value),
      itinerary: Math.round(review.categories.itinerary),
      title: review.title,
      body: review.body,
      photos: review.photos,
      travelerType: "couple",
      anonymous: false,
    });
  }

  async function submitComposer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!composer || busy) return;
    if (composer.title.trim().length < 3 || composer.body.trim().length < 10) {
      setComposerError(t("reviews.errorTitle"));
      return;
    }
    setBusy(true);
    try {
      const payload = {
        rating: composer.rating,
        categories: {
          guide: composer.guide,
          accommodation: composer.accommodation,
          value: composer.value,
          itinerary: composer.itinerary,
        },
        title: composer.title.trim(),
        body: composer.body.trim(),
      };
      if (composer.reviewId) {
        await api.reviews.update(composer.reviewId, payload);
        setMessage(t("reviews.updated"));
      } else {
        await api.reviews.create(ACCOUNT_CUSTOMER_ID, {
          ...payload,
          bookingId: composer.bookingId,
          tourId: composer.tourId,
          photos: composer.photos,
          travelerType: composer.travelerType,
          anonymous: composer.anonymous,
        });
        setMessage(t("reviews.published"));
      }
      setComposer(null);
      setTab("published");
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function removeReview(id: string) {
    await api.reviews.remove(id);
    setConfirmDelete(null);
    setMessage(t("reviews.deleted"));
    query.reload();
  }

  return (
    <div>
      <PageHeader title={t("reviews.title")} lede={t("reviews.lede")} />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      <div className="mb-4">
        <PillTabs
          ariaLabel={t("reviews.title")}
          active={tab}
          onChange={(id) => setTab(id as "to-review" | "published")}
          tabs={[
            { id: "to-review", label: t("reviews.tabToReview"), count: toReview.length },
            { id: "published", label: t("reviews.tabPublished"), count: mine.length },
          ]}
        />
      </div>

      {composer ? (
        <Panel
          title={t("reviews.composerTitle")}
          subtitle={composer.tourId ? (fa ? tourById.get(composer.tourId)?.title.fa : tourById.get(composer.tourId)?.title.en) : undefined}
          className="mb-5"
        >
          <form onSubmit={submitComposer} className="flex flex-col gap-4" noValidate>
            <div>
              <p className="font-sans text-sm font-medium">{t("reviews.overall")}</p>
              <StarRating
                value={composer.rating}
                label={t("reviews.overall")}
                onChange={(next) => setComposer({ ...composer, rating: next })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  { key: "guide", label: t("reviews.catGuide") },
                  { key: "accommodation", label: t("reviews.catAccommodation") },
                  { key: "value", label: t("reviews.catValue") },
                  { key: "itinerary", label: t("reviews.catItinerary") },
                ] as const
              ).map((item) => (
                <div key={item.key}>
                  <p className="font-sans text-xs font-medium text-muted-foreground">{item.label}</p>
                  <StarRating
                    value={composer[item.key]}
                    label={item.label}
                    onChange={(next) => setComposer({ ...composer, [item.key]: next })}
                  />
                </div>
              ))}
            </div>
            <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
              {t("reviews.titleLabel")}
              <input
                id="review-title"
                value={composer.title}
                onChange={(event) => setComposer({ ...composer, title: event.target.value })}
                placeholder={t("reviews.titlePlaceholder")}
                className="min-h-11 rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
              {t("reviews.bodyLabel")}
              <Textarea
                id="review-body"
                value={composer.body}
                onChange={(event) => setComposer({ ...composer, body: event.target.value })}
                placeholder={t("reviews.bodyPlaceholder")}
              />
            </label>

            <div>
              <p className="font-sans text-sm font-medium">{t("reviews.photos")}</p>
              <p className="font-sans text-xs text-muted-foreground">{t("reviews.photosHint")}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {composer.photos.map((photo, index) => (
                  <span key={`${photo}-${index}`} className="rounded-full bg-muted px-2.5 py-1 font-mono text-[11px]">
                    {photo}
                  </span>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setComposer({
                      ...composer,
                      photos: [...composer.photos, `photo-${composer.photos.length + 1}.jpg`].slice(0, 4),
                    })
                  }
                  disabled={composer.photos.length >= 4}
                >
                  <ImagePlus className="size-3.5" aria-hidden="true" />
                  {t("reviews.addPhoto")}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <label className="flex min-w-40 flex-1 flex-col gap-1.5 font-sans text-sm font-medium">
                {t("reviews.travelerType")}
                <Select
                  value={composer.travelerType}
                  onChange={(value) =>
                    setComposer({ ...composer, travelerType: value as ComposerState["travelerType"] })
                  }
                  options={[
                    { value: "solo", label: t("reviews.typeSolo") },
                    { value: "couple", label: t("reviews.typeCouple") },
                    { value: "family", label: t("reviews.typeFamily") },
                    { value: "friends", label: t("reviews.typeFriends") },
                  ]}
                />
              </label>
              <label className="inline-flex items-center gap-2 font-sans text-sm">
                <Checkbox
                  checked={composer.anonymous}
                  onCheckedChange={(checked) => setComposer({ ...composer, anonymous: Boolean(checked) })}
                  aria-label={t("reviews.anonymous")}
                />
                <span>
                  {t("reviews.anonymous")}
                  <span className="block font-sans text-[11px] text-muted-foreground">{t("reviews.anonymousHint")}</span>
                </span>
              </label>
            </div>

            {composerError ? (
              <p role="alert" className="font-sans text-sm text-destructive">
                {composerError}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button type="submit" loading={busy}>
                {busy ? t("reviews.saving") : composer.reviewId ? t("common.update") : t("reviews.submit")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setComposer(null)}>
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {tab === "to-review" ? (
        toReview.length === 0 ? (
          <EmptyState icon={<Star className="size-5" aria-hidden="true" />} title={t("reviews.toReviewEmpty")} />
        ) : (
          <ul className="flex flex-col gap-4">
            {toReview.map((booking) => {
              const tour = tourById.get(booking.tourId);
              return (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-overline text-muted-foreground">{t("reviews.tripDone")}</p>
                    <h2 className="mt-1 font-display text-xl leading-tight">
                      {tour ? (fa ? tour.title.fa : tour.title.en) : booking.tourId}
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground" dir="ltr">
                      {booking.ref}
                    </p>
                  </div>
                  <Button onClick={() => openComposer(booking)}>
                    <Star className="size-4" aria-hidden="true" />
                    {t("reviews.reviewCta")}
                  </Button>
                </li>
              );
            })}
          </ul>
        )
      ) : mine.length === 0 ? (
        <EmptyState icon={<MessageSquare className="size-5" aria-hidden="true" />} title={t("reviews.publishedEmpty")} />
      ) : (
        <ul className="flex flex-col gap-4">
          {mine.map((review) => {
            const tour = tourById.get(review.tourId);
            return (
              <li key={review.id} className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-sans text-xs text-muted-foreground">
                      {tour ? (fa ? tour.title.fa : tour.title.en) : review.tourId} ·{" "}
                      {formatDate(review.createdAt.slice(0, 10), locale)}
                    </p>
                    <h2 className="mt-1 font-display text-xl leading-tight">{review.title}</h2>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StarRating value={Math.round(review.rating)} label={t("reviews.overall")} />
                      <StatusPill status={review.status} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(review)}>
                      <Pencil className="size-3.5" aria-hidden="true" />
                      {t("reviews.edit")}
                    </Button>
                    {confirmDelete === review.id ? (
                      <Button size="sm" variant="destructive" onClick={() => void removeReview(review.id)}>
                        {t("common.confirm")}
                      </Button>
                    ) : (
                      <button
                        type="button"
                        aria-label={t("reviews.delete")}
                        title={t("reviews.deleteConfirm")}
                        onClick={() => setConfirmDelete(review.id)}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 font-sans text-sm text-muted-foreground">{review.body}</p>
                {review.photos.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {review.photos.map((photo) => (
                      <span key={photo} className="rounded-full bg-muted px-2.5 py-1 font-mono text-[11px]">
                        {photo}
                      </span>
                    ))}
                  </div>
                ) : null}
                {review.operatorReply ? (
                  <div className="mt-4 rounded-[var(--radius-control)] border-s-2 border-primary bg-primary-soft/50 p-3">
                    <p className="font-sans text-xs font-semibold text-primary">{t("reviews.operatorReply")}</p>
                    <p className="mt-1 font-sans text-sm">{review.operatorReply}</p>
                  </div>
                ) : null}
                <p className="mt-3 font-sans text-xs text-muted-foreground">
                  {t("reviews.helpful", { count: review.helpfulVotes })}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
