"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function MessagesView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [search, setSearch] = React.useState("");

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    return api.messages.threads(ACCOUNT_CUSTOMER_ID);
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const threads = query.data;
  const needle = search.trim().toLowerCase();
  const filtered = threads.filter((thread) => {
    if (!needle) return true;
    const last = thread.messages[thread.messages.length - 1]?.body ?? "";
    return `${thread.subject} ${thread.coordinatorName} ${last}`.toLowerCase().includes(needle);
  });

  return (
    <div>
      <PageHeader title={t("messages.title")} lede={t("messages.lede")} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          {threads.length > 0 ? (
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("messages.searchPlaceholder")}
              aria-label={t("common.search")}
              className="mb-3 min-h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          ) : null}

          {filtered.length === 0 ? (
            <EmptyState
              icon={<MessageCircle className="size-5" aria-hidden="true" />}
              title={threads.length === 0 ? t("messages.emptyTitle") : t("notifications.empty")}
              lede={threads.length === 0 ? t("messages.emptyLede") : undefined}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {filtered.map((thread) => {
                const last = thread.messages[thread.messages.length - 1];
                return (
                  <li key={thread.id}>
                    <Link
                      href={`/account/messages/${thread.slug}`}
                      className={`block rounded-[var(--radius-card)] border p-4 shadow-sm transition-colors hover:border-primary/50 ${
                        thread.unread ? "border-primary/40 bg-primary-soft/30" : "border-border bg-card"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-sans text-sm font-semibold">
                            {thread.unread ? (
                              <span className="inline-block size-2 shrink-0 rounded-full bg-highlight" aria-label={t("messages.unread")} />
                            ) : null}
                            <span className="truncate">{thread.subject}</span>
                          </p>
                          <p className="mt-0.5 font-sans text-xs text-muted-foreground">
                            {t("messages.coordinator")}: {thread.coordinatorName}
                          </p>
                        </div>
                        <StatusPill status={thread.status} />
                      </div>
                      {last ? (
                        <p className="mt-2 line-clamp-1 font-sans text-sm text-muted-foreground">
                          {last.author === "customer" ? `${t("messages.you")}: ` : ""}
                          {last.body}
                        </p>
                      ) : (
                        <p className="mt-2 font-sans text-sm text-muted-foreground">{t("messages.noMessages")}</p>
                      )}
                      <p className="mt-1.5 font-sans text-[11px] text-muted-foreground">
                        {formatDate(thread.updatedAt.slice(0, 10), locale)}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Panel className="hidden lg:block">
          <div className="flex flex-col items-center py-10 text-center">
            <span className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <MessageCircle className="size-5" aria-hidden="true" />
            </span>
            <p className="font-display text-xl">{t("messages.chooseTitle")}</p>
            <p className="mt-1.5 max-w-xs font-sans text-sm text-muted-foreground">{t("messages.chooseLede")}</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
