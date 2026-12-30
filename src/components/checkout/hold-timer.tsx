"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { HOLD_SECONDS } from "@/lib/checkout/pricing";
import { formatCountdown, holdSecondsLeft } from "@/lib/checkout/pricing";

const HOLD_KEY = "karvan:checkout-hold";

/**
 * A ticking clock through `useSyncExternalStore`: the server snapshot is a
 * constant, so prerender stays deterministic (L-021), and no `setState` happens
 * in an effect (L-024).
 */
export function useNow(intervalMs = 1000): number {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const id = window.setInterval(onChange, intervalMs);
      return () => window.clearInterval(id);
    },
    [intervalMs],
  );
  // `getSnapshot` must return a cached, stable value for the whole render.
  // Returning a raw `Date.now()` breaks React's snapshot consistency check and
  // loops the render until React error #185 (maximum update depth). Bucketing
  // to the tick keeps the value stable between renders and still ticks.
  const getSnapshot = React.useCallback(
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    [intervalMs],
  );
  return React.useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

/**
 * When this checkout's seat hold started. Stored in `sessionStorage` so a reload
 * resumes the *same* countdown instead of handing out a fresh 15 minutes; the
 * server snapshot is `0` (`null` to callers) because there is no hold before the
 * browser has a session.
 */
export function useHoldStart(): number | null {
  const subscribe = React.useCallback(() => () => {}, []);
  const getSnapshot = React.useCallback((): number => {
    try {
      const stored = window.sessionStorage.getItem(HOLD_KEY);
      if (stored) {
        const parsed = Number(stored);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
      const now = Date.now();
      window.sessionStorage.setItem(HOLD_KEY, String(now));
      return now;
    } catch {
      // Blocked storage: still show a countdown for this render tree.
      return 1;
    }
  }, []);
  const startedAt = React.useSyncExternalStore(subscribe, getSnapshot, () => 0);
  return startedAt > 0 ? startedAt : null;
}

export function HoldTimer({
  startedAtMs,
  label,
  expiredLabel,
  className,
}: {
  startedAtMs: number;
  /** Must contain `{time}`. */
  label: string;
  expiredLabel: string;
  className?: string;
}) {
  const nowMs = useNow(1000);
  const secondsLeft = holdSecondsLeft(startedAtMs, nowMs, HOLD_SECONDS);
  const expired = secondsLeft === 0;

  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-xs font-semibold",
        expired ? "bg-destructive/10 text-destructive" : "bg-primary-soft text-primary",
        className,
      )}
      role="status"
    >
      {/* `key` restarts the finite 0.9s pulse on every tick, so the dot beats
          with the countdown without an infinite animation (L-080). */}
      <span
        key={expired ? "expired" : secondsLeft}
        className={cn(
          "inline-block size-1.5 rounded-full",
          expired ? "bg-destructive" : "animate-hold-pulse bg-primary motion-reduce:animate-none",
        )}
        aria-hidden="true"
      />
      {expired ? expiredLabel : label.replace("{time}", formatCountdown(secondsLeft))}
    </p>
  );
}
