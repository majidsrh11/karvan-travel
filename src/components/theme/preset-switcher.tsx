"use client";

import { useTranslations } from "next-intl";
import { THEME_PRESETS } from "@/config/themes";
import { useThemePreset } from "@/components/theme/preset-provider";
import { cn } from "@/lib/cn";

/** Preset picker for the design-system page (writes data-theme on <html>). */
export function PresetSwitcher() {
  const t = useTranslations("presets");
  const { preset, setPreset } = useThemePreset();

  return (
    <div className="flex flex-wrap gap-3" role="group" aria-label={t("firouzeh")}>
      {THEME_PRESETS.map((item) => (
        <button
          key={item.slug}
          type="button"
          onClick={() => setPreset(item.slug)}
          aria-pressed={preset === item.slug}
          className={cn(
            "flex items-center gap-2.5 rounded-[var(--radius-control)] border bg-card px-3 py-2 text-start",
            "transition-[border-color,box-shadow] duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            preset === item.slug
              ? "border-primary shadow-sm"
              : "border-border hover:border-foreground/25",
          )}
        >
          <span className="flex overflow-hidden rounded-full border border-border">
            {item.swatch.map((colour) => (
              <span
                key={colour}
                aria-hidden="true"
                className="size-4"
                style={{ backgroundColor: colour }}
              />
            ))}
          </span>
          <span className="font-sans text-sm font-medium">{t(item.slug)}</span>
        </button>
      ))}
    </div>
  );
}
