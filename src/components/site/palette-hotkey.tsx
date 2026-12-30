"use client";

import * as React from "react";
import { useOverlayStore } from "@/stores/overlay-store";

/**
 * Global command-palette hotkeys (⌘K / Ctrl K, and `/` outside fields). Kept
 * separate from the palette itself so `cmdk` and the search UI load only when
 * the palette first opens (D-038).
 */
export function PaletteHotkey() {
  const open = useOverlayStore((state) => state.paletteOpen);
  const setOpen = useOverlayStore((state) => state.setPaletteOpen);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const inField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!open);
        return;
      }
      if (event.key === "/" && !inField && !open) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  return null;
}
