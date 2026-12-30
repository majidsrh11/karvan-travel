"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Motion primitives — fade/rise reveals, staggered children and a count-up.
 *
 * Rewritten without `motion/react` (D-038): the animation library was ~44 KB gz
 * on every page for a handful of small effects. These use IntersectionObserver
 * and CSS transitions, and render plain static markup on the server and for
 * reduced-motion users. Elements already in the viewport stay visible on first
 * paint (no flash, no LCP reset); only items scrolled into view later animate.
 */

type Phase = "static" | "hidden" | "shown";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

function useRevealPhase(
  ref: React.RefObject<HTMLElement | null>,
  reduced: boolean,
  threshold: number,
): Phase {
  const [phase, setPhase] = React.useState<Phase>("static");

  React.useEffect(() => {
    if (reduced) return;
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    let first = true;
    let revealed = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealed = true;
            setPhase("shown");
            observer.disconnect();
          } else if (first) {
            // Below the fold at mount: hide it until the user scrolls to it.
            setPhase("hidden");
          }
        }
        first = false;
      },
      { threshold, rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(element);
    return () => {
      if (!revealed) observer.disconnect();
    };
  }, [ref, reduced, threshold]);

  return reduced ? "static" : phase;
}

function phaseStyle(phase: Phase, delayMs: number): React.CSSProperties | undefined {
  if (phase === "static") return undefined;
  if (phase === "hidden") {
    return { opacity: 0, transform: "translateY(12px)" };
  }
  return {
    opacity: 1,
    transform: "none",
    transition: `opacity 0.4s ${EASE} ${delayMs}ms, transform 0.4s ${EASE} ${delayMs}ms`,
  };
}

type RevealTag = "div" | "section" | "li" | "article";

/** Fade + 12px rise once when scrolled into view. No-op with reduced motion. */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: RevealTag;
}) {
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const phase = useRevealPhase(ref, reduced, 0.2);
  return React.createElement(
    as,
    { ref, className, style: phaseStyle(phase, delay * 1000) },
    children,
  );
}

/**
 * Staggers direct `<StaggerItem>` children by 50ms each. Falls back to plain
 * markup with reduced motion.
 */
export function Stagger({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "ul";
}) {
  const items = React.Children.map(children, (child, index) => {
    if (React.isValidElement(child) && child.type === StaggerItem) {
      return React.cloneElement(child as React.ReactElement<{ index?: number }>, { index });
    }
    return child;
  });
  if (as === "ul") return <ul className={className}>{items}</ul>;
  return <div className={className}>{items}</div>;
}

export function StaggerItem({
  children,
  className,
  index = 0,
}: {
  children: React.ReactNode;
  className?: string;
  /** Set by `Stagger` to stagger siblings; defaults to 0. */
  index?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const phase = useRevealPhase(ref, reduced, 0.15);
  return (
    <div ref={ref} className={className} style={phaseStyle(phase, index * 50)}>
      {children}
    </div>
  );
}

/**
 * Counts from 0 to `to` the first time the number scrolls into view. Values
 * already on screen at load render final immediately; reduced motion always
 * renders the final value.
 */
export function CountUp({
  to,
  duration = 1.2,
  decimals = 0,
  suffix = "",
  className,
}: {
  to: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [value, setValue] = React.useState(to);
  const running = React.useRef(false);

  React.useEffect(() => {
    // Reduced motion renders the final value from the start; nothing to run.
    if (reduced) return;
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const start = () => {
      if (running.current) return;
      running.current = true;
      let raf = 0;
      const begin = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - begin) / (duration * 1000));
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(to * eased);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    };

    let stop: (() => void) | undefined;
    let first = true;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            observer.disconnect();
            if (!first) stop = start();
          }
        }
        first = false;
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, [reduced, to, duration]);

  return (
    <span ref={ref} className={cn("tabular", className)}>
      {value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}
