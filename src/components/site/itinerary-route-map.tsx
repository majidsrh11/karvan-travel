"use client";

import * as React from "react";
import type { ItineraryDay } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * Itinerary route map (brief §8.3). Draws the day stops as a polyline over a
 * normalised projection, with the selected day highlighted. This is the
 * interaction that will sit beside the MapLibre canvas in Phase 8: the geometry
 * and the day-to-stop link are real, only the tiles are missing.
 */
export function ItineraryRouteMap({
  days,
  activeDay,
  onSelectDay,
  label,
}: {
  days: ItineraryDay[];
  activeDay: number | null;
  onSelectDay: (day: number) => void;
  label: string;
}) {
  const points = React.useMemo(() => {
    const all = days.flatMap((day) =>
      day.stops.map((stop) => ({ day: day.day, lat: stop.lat, lng: stop.lng, name: stop.name })),
    );
    if (all.length === 0) return [];
    const lats = all.map((point) => point.lat);
    const lngs = all.map((point) => point.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = (maxLat - minLat) * 0.15 || 0.01;
    const padLng = (maxLng - minLng) * 0.15 || 0.01;

    return all.map((point) => ({
      ...point,
      x: ((point.lng - (minLng - padLng)) / (maxLng - minLng + padLng * 2)) * 100,
      // Invert Y: north is up.
      y: 100 - ((point.lat - (minLat - padLat)) / (maxLat - minLat + padLat * 2)) * 100,
    }));
  }, [days]);

  if (points.length === 0) return null;

  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-muted">
      <div className="topo absolute inset-0 opacity-70" aria-hidden="true" />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
        role="img"
        aria-label={label}
      >
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="0.6" strokeOpacity="0.45" strokeDasharray="1.5 1.5" />
        {points.map((point, index) => {
          const active = activeDay === point.day;
          return (
            <circle
              key={`${point.day}-${index}`}
              cx={point.x}
              cy={point.y}
              r={active ? 1.8 : 1}
              fill={active ? "var(--accent)" : "var(--primary)"}
              stroke="var(--card)"
              strokeWidth="0.3"
            />
          );
        })}
      </svg>

      <ul className="absolute inset-x-2 bottom-2 flex flex-wrap gap-1">
        {days.slice(0, 8).map((day) => (
          <li key={day.day}>
            <button
              type="button"
              onClick={() => onSelectDay(day.day)}
              aria-pressed={activeDay === day.day}
              className={cn(
                "rounded-full border px-2 py-0.5 font-sans text-[10px] font-semibold backdrop-blur",
                activeDay === day.day
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card/90 text-foreground hover:border-primary",
              )}
            >
              {day.day}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
