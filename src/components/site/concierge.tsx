"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Sparkles, X, Send } from "lucide-react";
import { useOverlayStore } from "@/stores/overlay-store";
import { api } from "@/lib/api/client";
import { aiProvider, type AiBlock, type AiMessage } from "@/lib/ai";
import type { Tour } from "@/lib/schemas";
import { formatPrice } from "@/lib/format";
import { useCurrencyStore } from "@/stores/currency-store";
import { cn } from "@/lib/cn";

type TourCard = Pick<
  Tour,
  "id" | "slug" | "title" | "basePriceCents" | "durationDays" | "ratingAvg"
>;

/**
 * Karvan AI Concierge (brief §7.4): a floating button and a side panel chat with
 * a mock brain. Clearly labelled as AI, never blocks the page, and the answers
 * are suggestions only — the CTA sends the traveller to the real trip planner.
 */
export function Concierge() {
  const t = useTranslations("concierge");
  const locale = useLocale();
  const open = useOverlayStore((state) => state.conciergeOpen);
  const setOpen = useOverlayStore((state) => state.setConciergeOpen);
  const [messages, setMessages] = React.useState<AiMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [tours, setTours] = React.useState<TourCard[]>([]);
  const listRef = React.useRef<HTMLDivElement>(null);
  // Monotonic ids: `Date.now()` is impure during render and can repeat within a
  // millisecond; a ref counter is deterministic and stable.
  const counter = React.useRef(0);

  React.useEffect(() => {
    if (!open || tours.length > 0) return;
    let cancelled = false;
    void api.tours.list({ pageSize: 24, sort: "recommended" }).then((page) => {
      if (cancelled) return;
      setTours(
        page.items.map((tour) => ({
          id: tour.id,
          slug: tour.slug,
          title: tour.title,
          basePriceCents: tour.basePriceCents,
          durationDays: tour.durationDays,
          ratingAvg: tour.ratingAvg,
        })),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [open, tours.length]);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setInput("");
    const seq = (counter.current += 1);
    const userMessage: AiMessage = {
      id: `u-${seq}`,
      role: "user",
      blocks: [{ type: "text", text: trimmed }],
    };
    setMessages((previous) => [...previous, userMessage]);

    const assistantId = `a-${seq}`;
    setMessages((previous) => [
      ...previous,
      { id: assistantId, role: "assistant", blocks: [{ type: "text", text: "" }] },
    ]);

    try {
      for await (const block of aiProvider.reply(trimmed, { locale, tours })) {
        setMessages((previous) =>
          previous.map((message) => {
            if (message.id !== assistantId) return message;
            if (block.type === "text") {
              const last = message.blocks[message.blocks.length - 1];
              // The typewriter replaces the trailing text block in place.
              if (last?.type === "text") {
                return {
                  ...message,
                  blocks: [...message.blocks.slice(0, -1), { type: "text", text: block.text }],
                };
              }
            }
            return { ...message, blocks: [...message.blocks, block] };
          }),
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const priceCurrency = useCurrencyStore((state) => state.currency);
  const activeCurrency = priceCurrency ?? (locale === "fa" ? "IRT" : "USD");
  const suggestions = aiProvider.suggestedPrompts(locale);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-5 end-5 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3",
          "font-sans text-sm font-semibold text-primary-foreground shadow-lg",
          "transition-transform duration-[var(--duration-2)] ease-[var(--ease-karvan)] hover:-translate-y-0.5",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          open && "hidden",
        )}
        aria-label={t("button")}
      >
        <Sparkles className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t("button")}</span>
      </button>

      {open ? (
        <aside
          role="dialog"
          aria-label={t("title")}
          className="fixed inset-y-0 end-0 z-50 flex w-[min(420px,100vw)] flex-col border-s border-border bg-background shadow-xl"
        >
          <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <p className="flex items-center gap-1.5 font-display text-lg">
                <Sparkles className="size-4 text-accent" aria-hidden="true" />
                {t("title")}
              </p>
              <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="space-y-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="block w-full rounded-[var(--radius-control)] border border-border bg-card px-3 py-2 text-start font-sans text-sm hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}

            {messages.map((message) => (
              <div key={message.id} className="space-y-2">
                <p className="text-overline text-muted-foreground">
                  {message.role === "user" ? "You" : "Karvan AI"}
                </p>
                {message.blocks.map((block, index) => (
                  <BlockView
                    key={`${message.id}-${index}`}
                    block={block}
                    currency={activeCurrency}
                    locale={locale}
                  />
                ))}
              </div>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
            className="border-t border-border p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                rows={2}
                placeholder={t("placeholder")}
                aria-label={t("placeholder")}
                className="min-h-11 flex-1 resize-none rounded-[var(--radius-control)] border border-input bg-card px-3 py-2 font-sans text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
              <button
                type="submit"
                disabled={busy || input.trim().length === 0}
                aria-label={t("send")}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">{t("disclaimer")}</p>
          </form>
        </aside>
      ) : null}
    </>
  );
}

function BlockView({
  block,
  currency,
  locale,
}: {
  block: AiBlock;
  currency: Parameters<typeof formatPrice>[1] extends { currency?: infer C } ? C : never;
  locale: string;
}) {
  if (block.type === "text") {
    return (
      <p className="whitespace-pre-wrap font-sans text-sm text-foreground">{block.text}</p>
    );
  }
  if (block.type === "chips") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {block.chips.map((chip) => (
          <span
            key={chip}
            className="rounded-full bg-primary-soft px-2 py-0.5 font-sans text-xs text-primary"
          >
            {chip}
          </span>
        ))}
      </div>
    );
  }
  if (block.type === "plan") {
    return (
      <ol className="space-y-1 rounded-[var(--radius-control)] border border-border bg-card p-3">
        {block.days.map((day) => (
          <li key={day.day} className="flex gap-2 font-sans text-sm">
            <span className="w-12 shrink-0 text-muted-foreground tabular">
              {day.day}
            </span>
            {day.title}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <a
      href={`/tours/${block.tour.slug}`}
      className="block rounded-[var(--radius-control)] border border-border bg-card p-3 hover:border-primary/40"
    >
      <p className="font-sans text-sm font-semibold">
        {locale === "fa" ? block.tour.title.fa : block.tour.title.en}
      </p>
      <p className="mt-1 font-sans text-xs text-muted-foreground">
        {block.tour.durationDays}d · ★ {block.tour.ratingAvg.toFixed(1)} ·{" "}
        {formatPrice(block.tour.basePriceCents, {
          locale,
          currency: currency ?? undefined,
        })}
      </p>
    </a>
  );
}
