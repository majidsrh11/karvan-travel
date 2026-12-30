"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { X } from "lucide-react";
import { api } from "@/lib/api/client";

const STORAGE_KEY = "karvan-announcement-dismissed";
const ROTATE_MS = 6000;

/**
 * Announcement bar above the header (brief §7.1, PLAN Phase 3 open item):
 * rotating translated messages, plus a live countdown to the end date of the
 * active `announcement` banner in the admin marketing module (passed from the
 * admin marketing module), read on the client so the site layout stays
 * prerenderable (a `new Date()` read in the layout broke the build, L-020).
 * With reduced motion the messages do not rotate; the user can still dismiss
 * the bar, and it stays dismissed for that campaign.
 */
export function AnnouncementBar() {
  const t = useTranslations("announcement");
  const locale = useLocale();
  const messages = (t.raw("messages") as string[]) ?? [];
  const [index, setIndex] = React.useState(0);
  const [now, setNow] = React.useState<number | null>(null);
  const [endsAt, setEndsAt] = React.useState<string | null>(null);
  const [dismissedNow, setDismissedNow] = React.useState(false);
  const token = endsAt ?? "session";
  const dismissedStored = React.useSyncExternalStore(
    () => () => undefined,
    () => {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === token;
      } catch {
        return false;
      }
    },
    () => false,
  );
  const dismissed = dismissedNow || dismissedStored;

  React.useEffect(() => {
    // The countdown is hidden below `sm` (`hidden sm:inline-flex`), so small
    // screens do not fetch it — no pointless request on mobile (D-038).
    if (!window.matchMedia("(min-width: 640px)").matches) return;
    let cancelled = false;
    void (async () => {
      try {
        const active = await api.announcement.current();
        if (cancelled) return;
        setEndsAt(active?.endsAt ?? null);
      } catch {
        // no countdown when the demo error switch is on; the messages still show
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (messages.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % messages.length), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  React.useEffect(() => {
    if (!endsAt) return;
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [endsAt]);

  if (dismissed || messages.length === 0) return null;

  let countdown: string | null = null;
  if (endsAt && now !== null) {
    const remaining = new Date(endsAt).getTime() - now;
    if (remaining <= 0) return null;
    const days = Math.floor(remaining / 86_400_000);
    const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    const fmt = (value: number, unit: "day" | "hour" | "minute") =>
      new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(value);
    const time =
      days > 0
        ? `${fmt(days, "day")} ${fmt(hours, "hour")}`
        : `${fmt(hours, "hour")} ${fmt(minutes, "minute")}`;
    countdown = t("endsIn", { time });
  }

  function dismiss() {
    setDismissedNow(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, token);
    } catch {
      // storage blocked: dismiss for this page only
    }
  }

  return (
    <div role="region" aria-label={t("label")} className="relative z-40 w-full bg-primary text-primary-foreground">
      <div className="mx-auto flex min-h-9 w-full max-w-[1320px] items-center gap-2 px-4 py-1.5 sm:gap-3 sm:px-6">
        <p className="min-w-0 flex-1 truncate text-center font-sans text-xs font-medium sm:text-[13px]">
          {messages[index % messages.length]}
        </p>
        <span className="hidden min-w-[7.5rem] shrink-0 justify-end px-2 font-sans text-[11px] font-semibold tabular sm:inline-flex">
          {countdown}
        </span>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("dismiss")}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-primary-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
