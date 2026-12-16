"use client";

import * as React from "react";
import { Download, Printer } from "lucide-react";

/**
 * Itinerary download (brief §8.3). A true branded PDF via @react-pdf/renderer is
 * a Phase 8 item; what ships now is honest: a print-ready document rendered from
 * the same itinerary data, opened in a new window and handed to the browser's
 * print-to-PDF. It is labelled as such in the UI copy, not sold as a PDF.
 */
export function ItineraryActions({
  title,
  days,
  labels,
}: {
  title: string;
  days: { day: number; title: string; description: string; meals: string[] }[];
  labels: { download: string; print: string; hint: string; heading: string; day: string };
}) {
  const [busy, setBusy] = React.useState(false);

  function printItinerary() {
    setBusy(true);
    const win = window.open("", "_blank", "noopener,noreferrer,width=820,height=900");
    if (!win) {
      setBusy(false);
      return;
    }
    const body = days
      .map(
        (day) => `
        <section>
          <h2>${labels.day} ${day.day} — ${escapeHtml(day.title)}</h2>
          <p>${escapeHtml(day.description)}</p>
          ${day.meals.length ? `<p class="meals">${day.meals.map(escapeHtml).join(" · ")}</p>` : ""}
        </section>`,
      )
      .join("");

    win.document.write(`<!doctype html><html><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page { margin: 18mm; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1f232b; line-height: 1.6; }
  header { border-bottom: 2px solid #0B7A75; padding-bottom: 12px; margin-bottom: 24px; }
  .brand { font-size: 12px; letter-spacing: .18em; text-transform: uppercase; color: #0B7A75; }
  h1 { font-size: 26px; margin: 6px 0 0; }
  h2 { font-size: 15px; margin: 20px 0 4px; }
  p { margin: 4px 0; font-size: 12px; }
  .meals { color: #66748d; font-size: 11px; }
  footer { margin-top: 28px; font-size: 10px; color: #8592a8; }
</style></head><body>
<header><p class="brand">Karvan Journeys</p><h1>${escapeHtml(title)}</h1></header>
${body}
<footer>${escapeHtml(labels.heading)} · karvanjourneys.example</footer>
</body></html>`);
    win.document.close();
    win.focus();
    win.print();
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={printItinerary}
        disabled={busy}
        className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-50"
      >
        <Download className="size-4" aria-hidden="true" />
        {labels.download}
      </button>
      <button
        type="button"
        onClick={printItinerary}
        disabled={busy}
        className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted disabled:opacity-50"
      >
        <Printer className="size-4" aria-hidden="true" />
        {labels.print}
      </button>
      <span className="font-sans text-[11px] text-muted-foreground">{labels.hint}</span>
    </div>
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
