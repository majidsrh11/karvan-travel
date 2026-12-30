"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { useOverlayStore } from "@/stores/overlay-store";
import { cn } from "@/lib/cn";

// The panel (AI brain, tour cards, chat) is loaded the first time it opens.
const ConciergePanel = dynamic(
  () => import("./concierge-panel").then((module) => module.ConciergePanel),
  { ssr: false },
);

/**
 * Karvan AI Concierge (brief §7.4): a floating button and a side panel chat with
 * a mock brain. Clearly labelled as AI, never blocks the page, and the answers
 * are suggestions only — the CTA sends the traveller to the real trip planner.
 */
export function Concierge() {
  const t = useTranslations("concierge");
  const open = useOverlayStore((state) => state.conciergeOpen);
  const setOpen = useOverlayStore((state) => state.setConciergeOpen);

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

      {open ? <ConciergePanel /> : null}
    </>
  );
}
