"use client";

import * as React from "react";
import { ItineraryRouteMap } from "./itinerary-route-map";
import { ItineraryActions } from "./itinerary-actions";
import type { ItineraryDay } from "@/lib/schemas";

/**
 * Client wrapper for the two interactive itinerary pieces (brief §8.3): the
 * route map and the download/print actions. The day list itself stays a server
 * component; only the selected-day highlight and the print window need state.
 */
export function ItineraryPanel({
  days,
  title,
  locale,
  pdfHref,
  labels,
  isItineraryTab
}: {
  days: ItineraryDay[];
  title: string;
  locale: string;
  pdfHref: string;
  labels: {
    download: string;
    print: string;
    hint: string;
    heading: string;
    day: string;
    route: string;
    selectDay: string;
  };
  isItineraryTab?: boolean;
}) {
  const [activeDay, setActiveDay] = React.useState<number | null>(days[0]?.day ?? null);

  const printable = days.map((day) => ({
    day: day.day,
    title: locale === "fa" ? day.title.fa : day.title.en,
    description: locale === "fa" ? day.description.fa : day.description.en,
    meals: day.meals as string[],
  }));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <div className="flex flex-col gap-4">
        <ItineraryActions
          title={title}
          days={printable}
          pdfHref={pdfHref}
          labels={{
            download: labels.download,
            print: labels.print,
            hint: labels.hint,
            heading: labels.heading,
            day: labels.day,
          }}
        />
      </div>

      <div>
        <p className="mb-2 text-overline text-muted-foreground">{labels.route}</p>
        <ItineraryRouteMap
          days={days}
          activeDay={activeDay}
          onSelectDay={setActiveDay}
          label={`${labels.route} — ${title}`}
        />
        {isItineraryTab ? null : null}
      </div>
    </div>
  );
}
