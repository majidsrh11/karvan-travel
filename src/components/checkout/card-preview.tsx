"use client";

import { cn } from "@/lib/cn";

/**
 * The live card preview (brief §8.15: "beautiful mock card form with live card
 * preview flip"). It flips in 3D to the back when the CVC has focus, which is the
 * one interaction that makes a mock form feel real.
 *
 * The number is masked to the last four — a preview that shows every digit in
 * clear is a screenshot waiting to leak a demo card into a real one.
 */
export function CardPreview({
  flipped,
  number,
  name,
  expiry,
  cvc,
  brandLabel,
}: {
  flipped: boolean;
  number: string;
  name: string;
  expiry: string;
  cvc: string;
  brandLabel: string;
}) {
  const digits = number.replace(/\D/gu, "");
  const masked = `•••• •••• •••• ${digits.slice(-4).padStart(4, "•")}`;

  return (
    <div className="order-1 sm:order-2 [perspective:1000px]" aria-hidden="true">
      <div
        className={cn(
          "relative h-[150px] w-full max-w-[260px] transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        {/* front */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-[14px] bg-night p-4 text-night-foreground shadow-lg [backface-visibility:hidden]">
          <div className="flex items-start justify-between">
            <span className="font-display text-lg">Karvan</span>
            <span className="font-sans text-[10px] font-semibold uppercase tracking-widest opacity-80">
              {brandLabel}
            </span>
          </div>
          <p className="font-mono text-sm tracking-wider" dir="ltr">
            {masked}
          </p>
          <div className="flex items-end justify-between gap-2 font-sans text-[10px] uppercase tracking-wide">
            <span className="min-w-0 truncate opacity-85">{name || "—"}</span>
            <span className="font-mono" dir="ltr">
              {expiry || "MM/YY"}
            </span>
          </div>
        </div>

        {/* back */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-[14px] bg-night p-4 text-night-foreground shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className="mt-2 h-8 rounded bg-white/80" />
          <div className="flex items-center justify-end gap-2">
            <span className="font-sans text-[10px] uppercase tracking-wide opacity-70">CVC</span>
            <span className="rounded bg-white/85 px-2 py-1 font-mono text-xs text-night">
              {cvc || "•••"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** `MM/YY` as the user types, without a slash until the month is complete. */
export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/gu, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
