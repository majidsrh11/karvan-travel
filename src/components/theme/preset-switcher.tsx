"use client";

import { useTranslations } from "next-intl";
import {
  DENSITY_OPTIONS,
  FONT_OPTIONS,
  RADIUS_OPTIONS,
  THEME_PRESETS,
} from "@/config/themes";
import { useThemePreset } from "@/components/theme/preset-provider";
import { cn } from "@/lib/cn";

const optionClass = (active: boolean) =>
  cn(
    "rounded-full border px-3 py-1 font-sans text-xs",
    active
      ? "border-primary bg-primary-soft text-primary"
      : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
  );

/** Preset picker for the design-system page (writes data-theme and the row 20 extras on <html>). */
export function PresetSwitcher() {
  const t = useTranslations("presets");
  const tc = useTranslations("customizer");
  const { preset, setPreset, font, setFont, radius, setRadius, density, setDensity } =
    useThemePreset();

  return (
    <div className="flex flex-col gap-5">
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

      <div className="rounded-[var(--radius-card)] border border-border bg-card p-4">
        <p className="text-overline text-muted-foreground">{tc("title")}</p>
        <div className="mt-3 flex flex-col gap-3">
          <div role="group" aria-label={tc("font")} className="flex flex-wrap items-center gap-2">
            <span className="w-28 font-sans text-xs text-muted-foreground">{tc("font")}</span>
            {FONT_OPTIONS.map((option) => (
              <button
                key={option.slug}
                type="button"
                aria-pressed={font === option.slug}
                onClick={() => setFont(option.slug)}
                className={optionClass(font === option.slug)}
              >
                {t(`customizer.fonts.${option.slug}` as never)}
              </button>
            ))}
          </div>
          <div role="group" aria-label={tc("radius")} className="flex flex-wrap items-center gap-2">
            <span className="w-28 font-sans text-xs text-muted-foreground">{tc("radius")}</span>
            {RADIUS_OPTIONS.map((option) => (
              <button
                key={option.slug}
                type="button"
                aria-pressed={radius === option.slug}
                onClick={() => setRadius(option.slug)}
                className={optionClass(radius === option.slug)}
              >
                {t(`customizer.radii.${option.slug}` as never)}
              </button>
            ))}
          </div>
          <div role="group" aria-label={tc("density")} className="flex flex-wrap items-center gap-2">
            <span className="w-28 font-sans text-xs text-muted-foreground">{tc("density")}</span>
            {DENSITY_OPTIONS.map((option) => (
              <button
                key={option.slug}
                type="button"
                aria-pressed={density === option.slug}
                onClick={() => setDensity(option.slug)}
                className={optionClass(density === option.slug)}
              >
                {t(`customizer.densities.${option.slug}` as never)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
