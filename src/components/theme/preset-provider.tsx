"use client";

import * as React from "react";
import {
  DEFAULT_PRESET,
  PRESET_STORAGE_KEY,
  isPresetSlug,
  presetAttribute,
  type ThemePresetSlug,
} from "@/config/themes";

const PRESET_EVENT = "karvan:preset-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PRESET_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PRESET_EVENT, callback);
  };
}

function getSnapshot(): ThemePresetSlug {
  const stored = window.localStorage.getItem(PRESET_STORAGE_KEY);
  return stored && isPresetSlug(stored) ? stored : DEFAULT_PRESET;
}

function getServerSnapshot(): ThemePresetSlug {
  return DEFAULT_PRESET;
}

interface PresetContextValue {
  preset: ThemePresetSlug;
  setPreset: (preset: ThemePresetSlug) => void;
}

const PresetContext = React.createContext<PresetContextValue | null>(null);

/**
 * Manages `data-theme` on <html> independently of next-themes' `.dark` class,
 * so the brand preset and the colour scheme never fight over the same attribute.
 * The stored value is read through `useSyncExternalStore` (no setState in an
 * effect, and no hydration mismatch).
 */
export function ThemePresetProvider({ children }: { children: React.ReactNode }) {
  const preset = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  React.useEffect(() => {
    const attr = presetAttribute(preset);
    if (attr) {
      document.documentElement.setAttribute("data-theme", attr);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [preset]);

  const setPreset = React.useCallback((next: ThemePresetSlug) => {
    window.localStorage.setItem(PRESET_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PRESET_EVENT));
  }, []);

  const value = React.useMemo(() => ({ preset, setPreset }), [preset, setPreset]);

  return <PresetContext.Provider value={value}>{children}</PresetContext.Provider>;
}

export function useThemePreset(): PresetContextValue {
  const context = React.useContext(PresetContext);
  if (!context) {
    throw new Error("useThemePreset must be used inside <ThemePresetProvider>");
  }
  return context;
}
