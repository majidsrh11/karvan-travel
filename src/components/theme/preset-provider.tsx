"use client";

import * as React from "react";
import {
  DEFAULT_DENSITY,
  DEFAULT_FONT,
  DEFAULT_PRESET,
  DEFAULT_RADIUS,
  DENSITY_OPTIONS,
  DENSITY_STORAGE_KEY,
  FONT_OPTIONS,
  FONT_STORAGE_KEY,
  PRESET_STORAGE_KEY,
  RADIUS_OPTIONS,
  RADIUS_STORAGE_KEY,
  isPresetSlug,
  presetAttribute,
  type ThemeDensity,
  type ThemeFont,
  type ThemePresetSlug,
  type ThemeRadius,
} from "@/config/themes";

const PRESET_EVENT = "karvan:preset-change";
const CUSTOM_EVENT = "karvan:theme-customise";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PRESET_EVENT, callback);
  window.addEventListener(CUSTOM_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PRESET_EVENT, callback);
    window.removeEventListener(CUSTOM_EVENT, callback);
  };
}

function getSnapshot(): ThemePresetSlug {
  const stored = window.localStorage.getItem(PRESET_STORAGE_KEY);
  return stored && isPresetSlug(stored) ? stored : DEFAULT_PRESET;
}

function getServerSnapshot(): ThemePresetSlug {
  return DEFAULT_PRESET;
}

function getFontSnapshot(): ThemeFont {
  const stored = window.localStorage.getItem(FONT_STORAGE_KEY);
  return FONT_OPTIONS.some((option) => option.slug === stored)
    ? (stored as ThemeFont)
    : DEFAULT_FONT;
}

function getRadiusSnapshot(): ThemeRadius {
  const stored = window.localStorage.getItem(RADIUS_STORAGE_KEY);
  return RADIUS_OPTIONS.some((option) => option.slug === stored)
    ? (stored as ThemeRadius)
    : DEFAULT_RADIUS;
}

function getDensitySnapshot(): ThemeDensity {
  const stored = window.localStorage.getItem(DENSITY_STORAGE_KEY);
  return DENSITY_OPTIONS.some((option) => option.slug === stored)
    ? (stored as ThemeDensity)
    : DEFAULT_DENSITY;
}

interface PresetContextValue {
  preset: ThemePresetSlug;
  setPreset: (preset: ThemePresetSlug) => void;
  font: ThemeFont;
  setFont: (font: ThemeFont) => void;
  radius: ThemeRadius;
  setRadius: (radius: ThemeRadius) => void;
  density: ThemeDensity;
  setDensity: (density: ThemeDensity) => void;
}

const PresetContext = React.createContext<PresetContextValue | null>(null);

/**
 * Manages `data-theme` on <html> independently of next-themes' `.dark` class,
 * so the brand preset and the colour scheme never fight over the same attribute.
 * The stored values are read through `useSyncExternalStore` (no setState in an
 * effect, and no hydration mismatch). Row 20 adds the display font, radius
 * scale and density settings as `data-font`, `data-radius` and `data-density`.
 */
export function ThemePresetProvider({ children }: { children: React.ReactNode }) {
  const preset = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const font = React.useSyncExternalStore(subscribe, getFontSnapshot, () => DEFAULT_FONT);
  const radius = React.useSyncExternalStore(subscribe, getRadiusSnapshot, () => DEFAULT_RADIUS);
  const density = React.useSyncExternalStore(subscribe, getDensitySnapshot, () => DEFAULT_DENSITY);

  React.useEffect(() => {
    const attr = presetAttribute(preset);
    if (attr) {
      document.documentElement.setAttribute("data-theme", attr);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [preset]);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-font", font);
    document.documentElement.setAttribute("data-radius", radius);
    document.documentElement.setAttribute("data-density", density);
  }, [font, radius, density]);

  const setPreset = React.useCallback((next: ThemePresetSlug) => {
    window.localStorage.setItem(PRESET_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PRESET_EVENT));
  }, []);

  const setFont = React.useCallback((next: ThemeFont) => {
    window.localStorage.setItem(FONT_STORAGE_KEY, next);
    window.dispatchEvent(new Event(CUSTOM_EVENT));
  }, []);

  const setRadius = React.useCallback((next: ThemeRadius) => {
    window.localStorage.setItem(RADIUS_STORAGE_KEY, next);
    window.dispatchEvent(new Event(CUSTOM_EVENT));
  }, []);

  const setDensity = React.useCallback((next: ThemeDensity) => {
    window.localStorage.setItem(DENSITY_STORAGE_KEY, next);
    window.dispatchEvent(new Event(CUSTOM_EVENT));
  }, []);

  const value = React.useMemo(
    () => ({ preset, setPreset, font, setFont, radius, setRadius, density, setDensity }),
    [preset, setPreset, font, setFont, radius, setRadius, density, setDensity],
  );

  return <PresetContext.Provider value={value}>{children}</PresetContext.Provider>;
}

export function useThemePreset(): PresetContextValue {
  const context = React.useContext(PresetContext);
  if (!context) {
    throw new Error("useThemePreset must be used inside <ThemePresetProvider>");
  }
  return context;
}
