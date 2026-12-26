"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { CHECKOUT_STEPS, stepIndex, type CheckoutStep } from "@/lib/checkout/steps";

/**
 * Step indicator for the focused checkout layout (brief §8.15). Every step is a
 * link so a visitor can go back without losing the draft; a step that has not
 * been reached yet is not clickable until the earlier ones are complete.
 */
export function CheckoutSteps({
  current,
  labels,
  ariaLabel,
  completedThrough,
  onSelect,
}: {
  current: CheckoutStep;
  labels: Record<CheckoutStep, string>;
  ariaLabel: string;
  /** Highest step index whose data is valid; later steps stay disabled. */
  completedThrough: number;
  onSelect: (step: CheckoutStep) => void;
}) {
  const activeIndex = stepIndex(current);

  return (
    <ol aria-label={ariaLabel} className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-3">
      {CHECKOUT_STEPS.map((step, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        const reachable = index <= completedThrough;
        return (
          <li key={step} className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => reachable && onSelect(step)}
              disabled={!reachable}
              aria-current={active ? "step" : undefined}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5",
                "font-sans text-xs font-semibold transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                active && "border-primary bg-primary text-primary-foreground",
                done && "border-primary/40 bg-primary-soft text-primary",
                !active && !done && "border-border text-muted-foreground",
                !reachable && "cursor-not-allowed opacity-60",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-full text-[10px]",
                  active ? "bg-primary-foreground/20" : done ? "bg-primary/15" : "bg-muted",
                )}
                aria-hidden="true"
              >
                {done ? <Check className="size-3" /> : index + 1}
              </span>
              <span className="hidden sm:inline">{labels[step]}</span>
              <span className="sm:hidden">{index + 1}</span>
            </button>
            {index < CHECKOUT_STEPS.length - 1 ? (
              <span
                className={cn("h-px w-3 sm:w-6", index < activeIndex ? "bg-primary/50" : "bg-border")}
                aria-hidden="true"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
