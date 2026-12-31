"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { Play } from "lucide-react";
import { KarvanImage } from "@/components/media/karvan-image";
import { Dialog, DialogContent } from "@/components/ui/overlays";

type RailTour = { id: string; title: { en: string; fa: string } };

type SortValue = "recommended" | "price-asc" | "rating";

/**
 * Budget histogram row (brief §8.1 reviews / §12 row 13). The bars are computed
 * from the review data so the length of each bar is the real share of reviews at
 * that score; the filter chips only narrow what is shown, they never invent
 * counts.
 */
export function ReviewWall({
  reviews,
  labels,
}: {
  reviews: {
    id: string;
    rating: number;
    title: string;
    body: string;
    language: string;
    photos: string[];
    video?: string | null;
    operatorReply: string | null;
    createdAt: string;
  }[];
  labels: {
    title: string;
    overline: string;
    summary: string;
    verified: string;
    photos: string;
    withPhotos: string;
    allRatings: string;
    notReviews: string;
    video: string;
    playVideo: string;
  };
}) {
  const locale = useLocale();
  const fa = locale === "fa";
  const [filter, setFilter] = React.useState<number | null>(null);
  const [sort, setSort] = React.useState<SortValue>("recommended");
  const [videoReview, setVideoReview] = React.useState<(typeof reviews)[number] | null>(null);

  const total = reviews.length;
  const average = total ? reviews.reduce((sum, review) => sum + review.rating, 0) / total : 0;
  const distribution = [5, 4, 3, 2, 1].map((score) => ({
    score,
    count: reviews.filter((review) => Math.round(review.rating) === score).length,
  }));

  const visible = React.useMemo(() => {
    let list = filter ? reviews.filter((review) => Math.round(review.rating) === filter) : reviews;
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return [...list].slice(0, 6);
  }, [reviews, filter, sort]);

  if (total === 0) return null;

  return (
    <section aria-labelledby="reviews-heading" className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">{labels.overline}</p>
            <h2 id="reviews-heading" className="mt-2 font-display text-display-lg">
              {labels.title}
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 font-sans text-sm">
            <span className="text-muted-foreground">{fa ? "مرتب‌سازی" : "Sort"}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortValue)}
              className="rounded-[var(--radius-control)] border border-border bg-card px-3 py-1.5 text-sm"
            >
              <option value="recommended">{fa ? "پیشنهادی" : "Recommended"}</option>
              <option value="rating">{fa ? "بالاترین امتیاز" : "Highest rating"}</option>
            </select>
          </label>
        </div>

        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          <div className="rounded-[var(--radius-card)] border border-border bg-card p-5">
            <p className="font-display text-4xl tabular">{average.toFixed(1)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {labels.summary.replace("{count}", String(total))}
            </p>

            <div className="mt-4 space-y-1.5">
              {distribution.map((row) => {
                const share = Math.round((row.count / total) * 100);
                const active = filter === row.score;
                return (
                  <button
                    key={row.score}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(active ? null : row.score)}
                    className="flex min-h-6 w-full items-center gap-2 font-sans text-xs"
                  >
                    <span className="w-6 text-end text-muted-foreground tabular">{row.score}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className={active ? "block h-full bg-accent" : "block h-full bg-primary"}
                        style={{ width: `${share}%` }}
                      />
                    </span>
                    <span className="w-8 text-end text-muted-foreground tabular">{row.count}</span>
                  </button>
                );
              })}
            </div>

            {filter ? (
              <button
                type="button"
                onClick={() => setFilter(null)}
                className="mt-3 font-sans text-xs text-primary hover:underline"
              >
                {labels.allRatings}
              </button>
            ) : null}
          </div>

          <div>
            {visible.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{labels.notReviews}</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {visible.map((review) => (
                  <li key={review.id} className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-card p-5">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${review.rating} / 5`}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <span
                            key={index}
                            aria-hidden="true"
                            className={
                              index < Math.round(review.rating)
                                ? "text-accent"
                                : "text-border"
                            }
                          >
                            ★
                          </span>
                        ))}
                      </span>
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">
                        {labels.verified}
                      </span>
                    </div>
                    <p className="font-sans text-sm font-semibold">{review.title}</p>
                    <p className="line-clamp-4 font-sans text-sm text-muted-foreground">{review.body}</p>
                    {review.video ? (
                      <button
                        type="button"
                        onClick={() => setVideoReview(review)}
                        aria-label={`${labels.playVideo}: ${review.title}`}
                        className="group relative block aspect-video w-full overflow-hidden rounded-[var(--radius-control)] border border-border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                      >
                        {review.photos[0] ? (
                          <KarvanImage
                            id={review.photos[0]}
                            locale={locale}
                            fill
                            sizes="(max-width: 640px) 100vw, 50vw"
                          />
                        ) : null}
                        <span className="absolute inset-0 flex items-center justify-center bg-[color:color-mix(in_oklch,var(--night)_30%,transparent)]">
                          <span className="inline-flex size-11 items-center justify-center rounded-full bg-card text-foreground shadow-md transition-transform group-hover:scale-105 motion-reduce:transition-none">
                            <Play className="size-4 translate-x-0.5" aria-hidden="true" />
                          </span>
                        </span>
                        <span className="absolute start-2 top-2 rounded-full bg-night/75 px-2 py-0.5 font-sans text-[10px] font-semibold text-night-foreground">
                          {labels.video}
                        </span>
                      </button>
                    ) : null}
                    {review.photos.length > 0 ? (
                      <p className="text-[11px] text-muted-foreground">
                        {labels.withPhotos.replace("{count}", String(review.photos.length))}
                      </p>
                    ) : null}
                    {review.operatorReply ? (
                      <p className="mt-1 border-s-2 border-primary/40 ps-2 text-xs text-muted-foreground">
                        {review.operatorReply}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <Dialog
        open={videoReview !== null}
        onOpenChange={(open) => {
          if (!open) setVideoReview(null);
        }}
      >
        <DialogContent
          title={labels.video}
          description={videoReview ? videoReview.title : undefined}
          closeLabel={fa ? "بستن" : "Close"}
        >
          {videoReview?.video ? (
            <video
              src={videoReview.video}
              poster={videoReview.photos[0] ? `/images/${videoReview.photos[0]}.webp` : undefined}
              controls
              playsInline
              className="aspect-video w-full rounded-[var(--radius-control)] bg-night"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export type { RailTour };
