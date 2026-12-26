"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Globe, Heart, Lock, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import { KarvanImage } from "@/components/media/karvan-image";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function WishlistView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [showCreate, setShowCreate] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [collections, items, toursPage] = await Promise.all([
      api.wishlist.collections(ACCOUNT_CUSTOMER_ID),
      api.wishlist.items(ACCOUNT_CUSTOMER_ID),
      api.tours.list({ pageSize: 100 }),
    ]);
    return { collections, items, tours: toursPage.items };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { collections, items, tours } = query.data;
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));

  async function createCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await api.wishlist.createCollection(ACCOUNT_CUSTOMER_ID, {
        name,
        description,
      });
      setName("");
      setDescription("");
      setShowCreate(false);
      setMessage(t("wishlist.created"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function renameCollection(id: string) {
    if (!renameValue.trim() || busy) return;
    setBusy(true);
    try {
      await api.wishlist.updateCollection(id, { name: renameValue });
      setRenamingId(null);
      setMessage(t("wishlist.renamed"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function toggleShare(id: string, shared: boolean) {
    setBusy(true);
    try {
      await api.wishlist.updateCollection(id, { shared: !shared });
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function deleteCollection(id: string) {
    setBusy(true);
    try {
      await api.wishlist.deleteCollection(id);
      setConfirmDelete(null);
      setMessage(t("wishlist.deleted"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={t("wishlist.title")}
        lede={t("wishlist.lede")}
        action={
          <Button onClick={() => setShowCreate((value) => !value)} aria-expanded={showCreate}>
            <Plus className="size-4" aria-hidden="true" />
            {t("wishlist.newCollection")}
          </Button>
        }
      />

      {showCreate ? (
        <form
          onSubmit={createCollection}
          className="mb-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm sm:max-w-lg"
        >
          <h2 className="font-display text-xl">{t("wishlist.createCollectionTitle")}</h2>
          <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
            {t("wishlist.collectionName")}
            <input
              id="new-collection-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("wishlist.collectionNamePlaceholder")}
              className="min-h-11 rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex flex-col gap-1.5 font-sans text-sm font-medium">
            {t("wishlist.collectionDesc")} <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
            <input
              id="new-collection-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("wishlist.collectionDescPlaceholder")}
              className="min-h-11 rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" loading={busy} disabled={!name.trim()}>
              {t("wishlist.create")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      {collections.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-5" aria-hidden="true" />}
          title={t("wishlist.emptyTitle")}
          lede={t("wishlist.emptyLede")}
          action={
            <Link
              href="/tours"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
            >
              {t("trips.explore")}
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => {
            const count = items.filter((item) => item.collectionId === collection.id).length;
            return (
              <article
                key={collection.id}
                className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm"
              >
                <div className="grid h-36 grid-cols-3 gap-0.5 bg-muted">
                  {[0, 1, 2].map((index) => {
                    const image = collection.coverImages[index] ?? tourById.get(items.find((item) => item.collectionId === collection.id)?.tourId ?? "")?.images[0];
                    return image ? (
                      <div key={index} className="relative">
                        <KarvanImage
                          id={image}
                          locale={locale}
                          fill
                          sizes="(max-width: 640px) 33vw, 16vw"
                          className="absolute inset-0 h-full w-full"
                        />
                      </div>
                    ) : (
                      <div key={index} className="bg-muted" aria-hidden="true" />
                    );
                  })}
                </div>
                <div className="p-4">
                  {renamingId === collection.id ? (
                    <form
                      className="flex gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void renameCollection(collection.id);
                      }}
                    >
                      <input
                        aria-label={t("wishlist.renameCollection")}
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        className="min-h-10 min-w-0 flex-1 rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                      />
                      <Button type="submit" size="sm" loading={busy}>
                        {t("common.save")}
                      </Button>
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/account/wishlist/${collection.slug}`} className="min-w-0">
                        <h2 className="truncate font-display text-xl leading-tight hover:underline">{collection.name}</h2>
                      </Link>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-sans text-[11px] text-muted-foreground">
                        {collection.shared ? (
                          <>
                            <Globe className="size-3" aria-hidden="true" />
                            {t("wishlist.shared")}
                          </>
                        ) : (
                          <>
                            <Lock className="size-3" aria-hidden="true" />
                            {t("wishlist.private")}
                          </>
                        )}
                      </span>
                    </div>
                  )}
                  {collection.description ? (
                    <p className="mt-1 line-clamp-2 font-sans text-xs text-muted-foreground">{collection.description}</p>
                  ) : null}
                  <p className="mt-2 font-sans text-xs font-medium text-muted-foreground">
                    {t("wishlist.itemCount", { count: formatNumber(count, locale) })}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/account/wishlist/${collection.slug}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
                    >
                      {t("wishlist.open")}
                      <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      aria-label={t("wishlist.renameCollection")}
                      title={t("wishlist.renameCollection")}
                      onClick={() => {
                        setRenamingId(collection.id);
                        setRenameValue(collection.name);
                      }}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-border hover:bg-muted"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t("wishlist.share")}
                      title={collection.shared ? t("wishlist.sharedLabel") : t("wishlist.privateLabel")}
                      aria-pressed={collection.shared}
                      onClick={() => void toggleShare(collection.id, collection.shared)}
                      className={`inline-flex size-9 items-center justify-center rounded-full border hover:bg-muted ${
                        collection.shared ? "border-primary text-primary" : "border-border"
                      }`}
                    >
                      <Share2 className="size-3.5" aria-hidden="true" />
                    </button>
                    {confirmDelete === collection.id ? (
                      <Button size="sm" variant="destructive" loading={busy} onClick={() => void deleteCollection(collection.id)}>
                        {t("common.confirm")}
                      </Button>
                    ) : (
                      <button
                        type="button"
                        aria-label={t("wishlist.deleteCollection")}
                        title={t("wishlist.deleteCollection")}
                        onClick={() => setConfirmDelete(collection.id)}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {confirmDelete === collection.id ? (
                    <p className="mt-2 font-sans text-[11px] text-destructive">{t("wishlist.deleteConfirm")}</p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
