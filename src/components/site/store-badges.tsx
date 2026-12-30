import * as React from "react";
import { Apple, Play } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * App-store badges drawn as artwork (two-line label + icon in a badge frame),
 * replacing the plain text pills. They are not links: the template has no real
 * store listings, so a link would be a dead end.
 */
export function StoreBadges({
  downloadLabel,
  getLabel,
  className,
  size = "md",
}: {
  downloadLabel: string;
  getLabel: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const badges = [
    { key: "app-store", Icon: Apple, pre: downloadLabel, name: "App Store" },
    { key: "google-play", Icon: Play, pre: getLabel, name: "Google Play" },
  ];
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {badges.map(({ key, Icon, pre, name }) => (
        <li key={key}>
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 text-night-foreground",
              size === "sm" ? "px-2.5 py-1" : "px-3 py-1.5",
            )}
          >
            <Icon className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden="true" />
            <span className="flex flex-col text-start leading-tight">
              <span
                className={cn(
                  "font-sans uppercase tracking-wide text-night-foreground/70",
                  size === "sm" ? "text-[8px]" : "text-[9px]",
                )}
              >
                {pre}
              </span>
              <span className={cn("font-sans font-semibold", size === "sm" ? "text-[11px]" : "text-xs")}>
                {name}
              </span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
