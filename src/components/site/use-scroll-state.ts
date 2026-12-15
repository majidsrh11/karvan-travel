"use client";

import * as React from "react";

export interface ScrollState {
  /** True once the page is scrolled past the morph threshold. */
  scrolled: boolean;
  /** True when scrolling down past the threshold (header should hide). */
  hidden: boolean;
  /** 0–1, how far through the document. */
  progress: number;
}

/**
 * Header scroll behaviour (brief §7.1): morph after 40px, hide on scroll-down,
 * reveal on scroll-up. Reads are batched into a rAF so the handler stays cheap.
 */
export function useScrollState(threshold = 40, hideAfter = 120): ScrollState {
  const [state, setState] = React.useState<ScrollState>({
    scrolled: false,
    hidden: false,
    progress: 0,
  });
  const frame = React.useRef(0);
  const lastY = React.useRef(0);

  React.useEffect(() => {
    const read = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const goingDown = y > lastY.current;
      setState({
        scrolled: y > threshold,
        hidden: goingDown && y > hideAfter,
        progress: Math.min(1, Math.max(0, y / max)),
      });
      lastY.current = y;
    };

    const onScroll = () => {
      if (frame.current) return;
      frame.current = window.requestAnimationFrame(() => {
        frame.current = 0;
        read();
      });
    };

    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame.current) window.cancelAnimationFrame(frame.current);
    };
  }, [threshold, hideAfter]);

  return state;
}
