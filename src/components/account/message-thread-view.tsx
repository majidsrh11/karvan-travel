"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Paperclip, Send } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  StarRating,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function MessageThreadView({ slug }: { slug: string }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [body, setBody] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [rating, setRating] = React.useState<number | null>(null);
  const markedRef = React.useRef<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    return api.messages.threads(ACCOUNT_CUSTOMER_ID);
  }, [hydrated, slug]);

  const thread = query.data?.find((item) => item.slug === slug) ?? null;

  React.useEffect(() => {
    if (!hydrated || !thread || !thread.unread) return;
    if (markedRef.current === thread.id) return;
    markedRef.current = thread.id;
    void api.messages.markRead(thread.id).then(() => query.reload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, thread?.id, thread?.unread]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  if (!thread) {
    return (
      <EmptyState
        title={t("trips.notFoundTitle")}
        lede={t("trips.notFoundLede")}
        action={
          <Link
            href="/account/messages"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t("messages.backToInbox")}
          </Link>
        }
      />
    );
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setMessage(null);
    try {
      await api.messages.send(thread!.id, text);
      setBody("");
      query.reload();
    } finally {
      setSending(false);
    }
  }

  async function rate(stars: number) {
    setRating(stars);
    await api.messages.rate(thread!.id, stars);
    query.reload();
  }

  return (
    <div>
      <Link
        href="/account/messages"
        className="mb-4 inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        {t("messages.backToInbox")}
      </Link>
      <PageHeader title={t("messages.title")} lede={thread.subject} />

      <Panel
        title={thread.subject}
        subtitle={`${t("messages.coordinator")}: ${thread.coordinatorName}`}
        action={<StatusPill status={thread.status} />}
      >
        <ul className="flex max-h-[480px] flex-col gap-3 overflow-y-auto pe-1">
          {thread.messages.map((item) => {
            const mine = item.author === "customer";
            return (
              <li
                key={item.id}
                className={`max-w-[85%] rounded-[var(--radius-control)] px-3.5 py-2.5 font-sans text-sm ${
                  mine ? "ms-auto bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                <p className="text-[10px] font-semibold opacity-75">
                  {mine ? t("messages.you") : thread.coordinatorName} ·{" "}
                  {formatDate(item.createdAt.slice(0, 10), locale)}
                </p>
                <p className="mt-0.5 whitespace-pre-line">{item.body}</p>
                {item.attachments.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {item.attachments.map((attachment) => (
                      <li
                        key={attachment.id}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] ${
                          mine ? "bg-white/20" : "bg-card"
                        }`}
                      >
                        <Paperclip className="size-3" aria-hidden="true" />
                        {attachment.name} ({attachment.sizeKb} KB)
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>

        {thread.status === "resolved" ? (
          <div className="mt-4 rounded-[var(--radius-control)] border border-border bg-muted/40 p-4">
            <p className="font-sans text-xs text-muted-foreground">{t("messages.resolvedNote")}</p>
            {thread.satisfactionRating || rating ? (
              <div className="mt-2 flex items-center gap-2">
                <StarRating value={rating ?? thread.satisfactionRating ?? 0} label={t("messages.ratingTitle")} />
                <span role="status" className="font-sans text-xs text-success">
                  {t("messages.thanksRating")}
                </span>
              </div>
            ) : (
              <>
                <p className="mt-2 font-sans text-sm font-semibold">{t("messages.ratingTitle")}</p>
                <p className="font-sans text-xs text-muted-foreground">{t("messages.ratingLede")}</p>
                <div className="mt-2">
                  <StarRating value={0} label={t("messages.ratingTitle")} onChange={(stars) => void rate(stars)} />
                </div>
              </>
            )}
          </div>
        ) : null}

        <form onSubmit={send} className="mt-4 flex flex-col gap-2">
          <Textarea
            aria-label={t("messages.placeholder")}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t("messages.placeholder")}
            className="min-h-20"
          />
          <div className="flex flex-wrap items-center gap-2">
            {[t("messages.quick1"), t("messages.quick2"), t("messages.quick3")].map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => setBody(reply)}
                className="rounded-full border border-border px-3 py-1.5 font-sans text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                {reply}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="font-sans text-[11px] text-muted-foreground">{t("messages.quickReplies")}</p>
            <Button type="submit" loading={sending} disabled={!body.trim()}>
              <Send className="size-4" aria-hidden="true" />
              {sending ? t("messages.sending") : t("messages.send")}
            </Button>
          </div>
          {message ? (
            <p role="status" className="font-sans text-sm text-success">
              {message}
            </p>
          ) : null}
        </form>
      </Panel>
    </div>
  );
}
