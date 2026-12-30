"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Settings2 } from "lucide-react";
import { useOverlayStore } from "@/stores/overlay-store";
import { cn } from "@/lib/cn";

// The route list, presets and reset controls load the first time the panel opens.
const DemoNavigatorPanel = dynamic(
  () => import("./demo-navigator-panel").then((module) => module.DemoNavigatorPanel),
  { ssr: false },
);

/**
 * Demo Navigator (brief §4). Gated by NEXT_PUBLIC_DEMO_MODE and mounted only in
 * that mode, so the real header stays a clean travel IA instead of leaking
 * template internals. Lists every route from the registry, plus the role
 * switcher, theme preset, error-rate toggle and "reset demo data".
 */
export function DemoNavigator() {
  const t = useTranslations("demo");
  const open = useOverlayStore((state) => state.demoOpen);
  const setOpen = useOverlayStore((state) => state.setDemoOpen);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-5 start-5 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2",
          "font-sans text-xs font-semibold text-foreground shadow-lg",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        )}
        aria-expanded={open}
        aria-label={t("title")}
      >
        <Settings2 className="size-3.5" aria-hidden="true" />
        {t("open")}
      </button>

      {open ? <DemoNavigatorPanel /> : null}
    </>
  );
}
