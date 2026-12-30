"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, GitCompare, Globe, Lock, Trash2, TrendingDown } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import { KarvanImage } from "@/components/media/karvan-image";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/toggle";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  Panel,
  Select,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function WishlistCollectionView({ slug }: { slug: string }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [sort, setSort] = React.useState<"newest" | "price">("newest");
  const [compareIds, setCompareIds] = React.useState<string[]>([]);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [confirmRemove, setConfirmRemove] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [collections, items, toursPage] = await Promise.all([
      api.wishlist.collections(ACCOUNT_CUSTOMER_ID),
      api.wishlist.items(ACCOUNT_CUSTOMER_ID),
      api.tours.list({ pageSize: 100 }),
    ]);
    return { collections, items, tours: toursPage.items };
  }, [hydrated, slug]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { collections, items, tours } = query.data;
  const collection = collections.find((item) => item.slug === slug) ?? null;
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));

  if (!collection) {
    return (
      <EmptyState
        title={t("trips.notFoundTitle")}
        lede={t("trips.notFoundLede")}
        action={
          <Link
            href="/account/wishlist"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t("wishlist.backToCollections")}
          </Link>
        }
      />
    );
  }

  const collectionItems = items
    .filter((item) => item.collectionId === collection.id)
    .map((item) => ({ item, tour: tourById.get(item.tourId) }))
    .filter((entry): entry is { item: (typeof items)[number]; tour: NonNullable<typeof entry.tour> } =>
      Boolean(entry.tour),
    )
    .sort((a, b) => {
      if (sort === "price") return a.tour.basePriceCents - b.tour.basePriceCents;
      return b.item.addedAt.localeCompare(a.item.addedAt);
    });

  const compared = compareIds
    .map((id) => collectionItems.find((entry) => entry.item.tourId === id))
    .filter((entry): entry is (typeof collectionItems)[number] => Boolean(entry));

  async function updateItem(id: string, patch: { note?: string; priceDropAlert?: boolean; collectionId?: string }) {
    setBusyId(id);
    try {
      await api.wishlist.updateItem(id, patch);
      query.reload();
    } finally {
      setBusyId(null);
    }
  }

  async function saveNote(id: string, fallback: string) {
    await updateItem(id, { note: notes[id] ?? fallback });
    setMessage(t("wishlist.noteSaved"));
  }

  async function removeItem(id: string) {
    setBusyId(id);
    try {
      await api.wishlist.removeItem(id);
      setConfirmRemove(null);
      setCompareIds((prev) => prev.filter((value) => value !== id));
      setMessage(t("wishlist.removed"));
      query.reload();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleShare() {
    await api.wishlist.updateCollection(collection!.id, { shared: !collection!.shared });
    query.reload();
  }

  function toggleCompare(tourId: string, checked: boolean) {
    setCompareIds((prev) => {
      if (checked) return prev.includes(tourId) ? prev : [...prev, tourId].slice(0, 3);
      return prev.filter((value) => value !== tourId);
    });
  }

  return (
    <div>
      <Link
        href="/account/wishlist"
        className="mb-4 inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        {t("wishlist.backToCollections")}
      </Link>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">{collection.name}</h1>
          {collection.description ? (
            <p className="mt-1.5 font-sans text-sm text-muted-foreground">{collection.description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleShare()}
            aria-pressed={collection.shared}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 font-sans text-xs font-semibold ${
              collection.shared ? "border-primary text-primary" : "border-border"
            } hover:bg-muted`}
          >
            {collection.shared ? <Globe className="size-3.5" aria-hidden="true" /> : <Lock className="size-3.5" aria-hidden="true" />}
            {collection.shared ? t("wishlist.sharedLabel") : t("wishlist.privateLabel")}
          </button>
          <Select
            aria-label={t("wishlist.sortNewest")}
            value={sort}
            onChange={(value) => setSort(value as "newest" | "price")}
            options={[
              { value: "newest", label: t("wishlist.sortNewest") },
              { value: "price", label: t("wishlist.sortPrice") },
            ]}
            className="w-auto min-w-36"
          />
          <Button
            variant="outline"
            onClick={() => setCompareOpen(true)}
            disabled={compareIds.length < 2}
          >
            <GitCompare className="size-4" aria-hidden="true" />
            {t("wishlist.compare")} ({compareIds.length})
          </Button>
        </div>
      </div>

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      {compareOpen && compared.length >= 2 ? (
        <Panel
          title={t("wishlist.compareTitle")}
          subtitle={t("wishlist.compareLede")}
          className="mb-5 overflow-x-auto"
          action={
            <Button variant="ghost" size="sm" onClick={() => setCompareOpen(false)}>
              {t("wishlist.compareClose")}
            </Button>
          }
        >
          <table className="w-full min-w-[520px] border-collapse text-start font-sans text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 pe-4 text-start font-medium text-muted-foreground">{t("wishlist.compareTour")}</th>
                {compared.map(({ tour }) => (
                  <th key={tour.id} className="py-2 pe-4 text-start font-semibold">
                    {fa ? tour.title.fa : tour.title.en}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border">
                <td className="py-2 pe-4 text-muted-foreground">{t("wishlist.comparePrice")}</td>
                {compared.map(({ tour }) => (
                  <td key={tour.id} className="py-2 pe-4 tabular font-semibold">
                    {formatPrice(tour.basePriceCents, { locale })}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 pe-4 text-muted-foreground">{t("wishlist.compareDuration")}</td>
                {compared.map(({ tour }) => (
                  <td key={tour.id} className="py-2 pe-4 tabular">
                    {tour.durationDays} {t("common.days")}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 pe-4 text-muted-foreground">{t("wishlist.compareRating")}</td>
                {compared.map(({ tour }) => (
                  <td key={tour.id} className="py-2 pe-4 tabular">
                    {tour.ratingAvg.toFixed(1)} ({tour.ratingCount})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pe-4 text-muted-foreground">{t("wishlist.compareStyle")}</td>
                {compared.map(({ tour }) => (
                  <td key={tour.id} className="py-2 pe-4 capitalize">
                    {tour.style}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Panel>
      ) : null}

      {collectionItems.length === 0 ? (
        <EmptyState
          title={t("wishlist.emptyCollection")}
          action={
            <Link
              href="/tours"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
            >
              {t("wishlist.addTours")}
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {collectionItems.map(({ item, tour }) => {
            const dropped = tour.basePriceCents < item.priceAtAddCents;
            const saveCents = Math.max(0, item.priceAtAddCents - tour.basePriceCents);
            return (
              <li
                key={item.id}
                className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm"
              >
                <div className="flex flex-col sm:flex-row">
                  <Link href={`/tours/${tour.slug}`} className="relative block h-36 shrink-0 sm:h-auto sm:w-56">
                    <span className="sr-only">{locale === "fa" ? tour.title.fa : tour.title.en}</span>
                    <KarvanImage
                      id={tour.images[0]!}
                      locale={locale}
                      fill
                      sizes="(max-width: 640px) 100vw, 224px"
                      className="absolute inset-0 h-full w-full"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/tours/${tour.slug}`} className="font-display text-xl leading-tight hover:underline">
                          {fa ? tour.title.fa : tour.title.en}
                        </Link>
                        <p className="mt-0.5 font-sans text-xs text-muted-foreground">
                          {tour.durationDays} {t("common.days")} · {formatDate(item.addedAt.slice(0, 10), locale)}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="font-sans text-lg font-semibold tabular">
                          {formatPrice(tour.basePriceCents, { locale })}
                        </p>
                        {dropped ? (
                          <p className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-success">
                            <TrendingDown className="size-3.5" aria-hidden="true" />
                            {t("wishlist.drop", { amount: formatPrice(saveCents, { locale }) })}
                          </p>
                        ) : (
                          <p className="font-sans text-xs text-muted-foreground">
                            {t("wishlist.was")} {formatPrice(item.priceAtAddCents, { locale })}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 font-sans text-sm">
                        <Checkbox
                          checked={compareIds.includes(tour.id)}
                          onCheckedChange={(checked) => toggleCompare(tour.id, Boolean(checked))}
                          aria-label={`${t("wishlist.compare")} ${fa ? tour.title.fa : tour.title.en}`}
                        />
                        {t("wishlist.compare")}
                      </label>
                      <label className="inline-flex items-center gap-2 font-sans text-sm">
                        <Switch
                          checked={item.priceDropAlert}
                          disabled={busyId === item.id}
                          onCheckedChange={(checked) => void updateItem(item.id, { priceDropAlert: Boolean(checked) })}
                          aria-label={t("wishlist.priceAlert")}
                        />
                        {item.priceDropAlert ? t("wishlist.priceAlertOn") : t("wishlist.priceAlertOff")}
                      </label>
                    </div>

                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                      <label className="flex min-w-0 flex-1 flex-col gap-1 font-sans text-xs font-medium text-muted-foreground">
                        {t("wishlist.notesTitle")}
                        <input
                          value={notes[item.id] ?? item.note}
                          onChange={(event) => setNotes((prev) => ({ ...prev, [item.id]: event.target.value }))}
                          placeholder={t("wishlist.notePlaceholder")}
                          className="min-h-10 w-full rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                        />
                      </label>
                      <Button size="sm" variant="outline" loading={busyId === item.id} onClick={() => void saveNote(item.id, item.note)}>
                        {t("wishlist.saveNote")}
                      </Button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Select
                        aria-label={t("wishlist.moveTo")}
                        value={item.collectionId}
                        onChange={(value) => void updateItem(item.id, { collectionId: value })}
                        options={collections.map((option) => ({ value: option.id, label: option.name }))}
                        className="w-auto min-w-40 text-xs"
                      />
                      <Link
                        href={`/tours/${tour.slug}`}
                        className="inline-flex min-h-9 items-center rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                      >
                        {t("wishlist.viewTour")}
                      </Link>
                      {confirmRemove === item.id ? (
                        <Button size="sm" variant="destructive" loading={busyId === item.id} onClick={() => void removeItem(item.id)}>
                          {t("common.confirm")}
                        </Button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(item.id)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          {t("wishlist.removeItem")}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
