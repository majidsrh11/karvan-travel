"use client";

import { RotateCcw } from "lucide-react";

/**
 * Retry button for `/offline` (brief §8.17). Lives in a client component because
 * `location.reload()` cannot be attached to a server-rendered anchor.
 */
export function ReloadButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border border-white/25 px-5 font-sans text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
    >
      <RotateCcw className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}
