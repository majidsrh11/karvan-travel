"use client";

import * as React from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Thin route progress bar (brief §7.6). The App Router gives no navigation
 * events in `next/link` prefetch mode, so this animates on a pathname change:
 * it completes to 100% and fades, which reads as progress without lying about
 * an exact percentage.
 */
/** Offline banner (brief §7.6): appears when the browser loses the network. */
export function OfflineBanner() {
  const offline = React.useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => !navigator.onLine,
    () => false,
  );

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[65] bg-night px-4 py-2 text-center font-sans text-xs text-night-foreground"
    >
      You are offline — the itinerary and e-tickets you have downloaded still work.
    </div>
  );
}

export function RouteProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(false);
  const first = React.useRef(true);

  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setVisible(true);
    setProgress(12);
    const raf1 = window.requestAnimationFrame(() => setProgress(72));
    const done = window.setTimeout(() => setProgress(100), 220);
    const hide = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 620);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(done);
      window.clearTimeout(hide);
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms linear" }}
    >
      <div
        className="h-full bg-primary"
        style={{
          width: `${progress}%`,
          transition: "width 260ms cubic-bezier(0.2,0.8,0.2,1)",
        }}
      />
    </div>
  );
}
