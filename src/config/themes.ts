/**
 * Brand presets (brief §5.1). The slug is what goes on `<html data-theme>`;
 * "firouzeh" is the default and therefore has no attribute.
 */
export const THEME_PRESETS = [
  {
    slug: "firouzeh",
    labelKey: "presets.firouzeh",
    swatch: ["#0B7A75", "#F2A33A", "#FBF8F3"],
  },
  {
    slug: "lapis",
    labelKey: "presets.lapis",
    swatch: ["#2F45A8", "#C8A75A", "#F8F8FC"],
  },
  {
    slug: "sahara",
    labelKey: "presets.sahara",
    swatch: ["#C2562B", "#E9C9A3", "#FBF6EF"],
  },
  {
    slug: "fjord",
    labelKey: "presets.fjord",
    swatch: ["#2C6E9B", "#7FB7D9", "#F4F8FB"],
  },
  {
    slug: "jungle",
    labelKey: "presets.jungle",
    swatch: ["#1F7A4D", "#A3C93A", "#F4F8F1"],
  },
  {
    slug: "noir",
    labelKey: "presets.noir",
    swatch: ["#1A1816", "#C8A75A", "#F7F4EE"],
  },
] as const;

export type ThemePresetSlug = (typeof THEME_PRESETS)[number]["slug"];

export const DEFAULT_PRESET: ThemePresetSlug = "firouzeh";
export const PRESET_STORAGE_KEY = "karvan-theme-preset";

/** The `data-theme` value for a preset — `undefined` for the default. */
export function presetAttribute(slug: ThemePresetSlug): string | undefined {
  return slug === DEFAULT_PRESET ? undefined : slug;
}

export function isPresetSlug(value: string): value is ThemePresetSlug {
  return THEME_PRESETS.some((preset) => preset.slug === value);
}
