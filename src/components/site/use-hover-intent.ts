"use client";

import * as React from "react";

export interface HoverIntentOptions {
  /** Delay before opening (brief §7.1 asks for 120ms). */
  openDelay?: number;
  /** Delay before closing, so the pointer can cross a gap. */
  closeDelay?: number;
}

/**
 * Hover intent for the mega menus. Opens after a short delay so a pointer
 * merely passing over the bar does not flash a panel, and closes with a grace
 * period so moving from the trigger into the panel does not close it.
 *
 * Keyboard and click are handled separately by the caller; this hook only
 * owns the hover timers.
 */
export function useHoverIntent({
  openDelay = 120,
  closeDelay = 180,
}: HoverIntentOptions = {}) {
  const [open, setOpen] = React.useState(false);
  const openTimer = React.useRef<number | undefined>(undefined);
  const closeTimer = React.useRef<number | undefined>(undefined);

  const clear = () => {
    if (openTimer.current) window.clearTimeout(openTimer.current);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    openTimer.current = undefined;
    closeTimer.current = undefined;
  };

  const onPointerEnter = React.useCallback(() => {
    clear();
    openTimer.current = window.setTimeout(() => setOpen(true), openDelay);
  }, [openDelay]);

  const onPointerLeave = React.useCallback(() => {
    clear();
    closeTimer.current = window.setTimeout(() => setOpen(false), closeDelay);
  }, [closeDelay]);

  const openNow = React.useCallback(() => {
    clear();
    setOpen(true);
  }, []);

  const closeNow = React.useCallback(() => {
    clear();
    setOpen(false);
  }, []);

  React.useEffect(() => clear, []);

  return { open, setOpen, openNow, closeNow, onPointerEnter, onPointerLeave };
}
