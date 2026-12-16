import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * App band (brief §8.1 section 14 / §12 row 15): night-coloured, with a device
 * frame drawn in CSS showing a real screen rather than a stock mockup image.
 * The QR is a deterministic block pattern — a decorative stand-in until
 * `qrcode.react` is wired in Phase 8; it is labelled as such in the copy.
 */
export function AppBand({
  title,
  body,
  bullets,
  scanLabel,
  storeBadges,
}: {
  title: string;
  body: string;
  bullets: string[];
  scanLabel: string;
  storeBadges: [string, string];
}) {
  return (
    <section className="relative overflow-hidden bg-night text-night-foreground">
      <div className="topo absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="grain absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-[1320px] items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="font-display text-display-lg">{title}</h2>
          <p className="mt-3 max-w-lg text-night-foreground/75">{body}</p>
          <ul className="mt-5 space-y-2">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2 font-sans text-sm text-night-foreground/85">
                <span className="mt-1.5 inline-block size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {storeBadges.map((badge) => (
              <span
                key={badge}
                className="rounded-lg border border-white/25 px-3 py-2 font-sans text-xs font-semibold"
              >
                {badge}
              </span>
            ))}
            <span className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
              <QrPattern />
              <span className="font-sans text-[11px] text-night-foreground/60">{scanLabel}</span>
            </span>
          </div>
        </div>

        {/* Device frame */}
        <div className="mx-auto hidden w-[240px] rounded-[2rem] border-4 border-white/15 bg-background p-2 shadow-2xl sm:block">
          <div className="overflow-hidden rounded-[1.6rem] bg-card">
            <div className="flex items-center justify-between bg-primary px-3 py-2 text-[10px] text-primary-foreground">
              <span className="font-semibold">Karvan</span>
              <span className="opacity-80">9:41</span>
            </div>
            <div className="space-y-2 p-3">
              <div className="h-16 rounded-lg bg-[linear-gradient(135deg,var(--primary-soft),var(--muted))]" />
              <div className="space-y-1">
                <div className="h-2 w-3/4 rounded bg-muted" />
                <div className="h-2 w-1/2 rounded bg-muted" />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div key={index} className={cn("h-8 rounded", index % 2 ? "bg-muted" : "bg-primary-soft")} />
                ))}
              </div>
              <div className="h-2 w-2/3 rounded bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Deterministic QR-like square. Decorative only. */
function QrPattern() {
  const cells = 9;
  const seed = [
    "110010011", "101011010", "110010011", "001100100", "111011111",
    "000100010", "110011011", "101010100", "110011001",
  ];
  return (
    <svg width="34" height="34" viewBox={`0 0 ${cells} ${cells}`} aria-hidden="true">
      {seed.map((row, y) =>
        row.split("").map((cell, x) =>
          cell === "1" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null,
        ),
      )}
    </svg>
  );
}
