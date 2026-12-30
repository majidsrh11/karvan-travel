"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Map as MapIcon, Plus, Minus, Crosshair } from "lucide-react";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { formatPrice } from "@/lib/format";
import type { Destination, Tour } from "@/lib/schemas";
import { cn } from "@/lib/cn";

interface MapPoint {
  tour: Tour;
  lng: number;
  lat: number;
}

const MARKER_BASE =
  "rounded-full border px-2 py-1 font-sans text-[11px] font-semibold shadow-sm transition-[transform,background-color] border-border bg-card text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const MARKER_ACTIVE = "z-10 scale-110 border-primary bg-primary text-primary-foreground";

/**
 * Map split view (brief §8.2) on MapLibre with OpenStreetMap raster tiles and
 * real markers. `maplibre-gl` is loaded with a dynamic `import()` inside the
 * effect, so the library stays out of the first-load bundle; until the map is
 * ready (or if WebGL/tiles fail) the existing styled canvas with the same
 * markers is shown, so the interaction never dead-ends.
 */
export function TourMapPanel({
  tours,
  destinations,
  activeId,
  onHover,
  onQuickView,
}: {
  tours: Tour[];
  destinations: Destination[];
  activeId: string | null;
  onHover: (id: string | null) => void;
  onQuickView: (tour: Tour) => void;
}) {
  const locale = useLocale();
  const t = useTranslations("tours");
  const fa = locale === "fa";
  const [ready, setReady] = React.useState(false);
  const [fallbackZoom, setFallbackZoom] = React.useState(1);

  const mapContainer = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<MapLibreMap | null>(null);
  const moduleRef = React.useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = React.useRef(new Map<string, { marker: MapLibreMarker; element: HTMLButtonElement }>());
  const fitRef = React.useRef<() => void>(() => undefined);
  const handlersRef = React.useRef({ onHover, onQuickView });
  React.useEffect(() => {
    handlersRef.current = { onHover, onQuickView };
  }, [onHover, onQuickView]);

  const points = React.useMemo<MapPoint[]>(() => {
    const byId = new Map(destinations.map((destination) => [destination.id, destination]));
    return tours
      .map((tour) => {
        const destination = byId.get(tour.destinationId);
        return destination ? { tour, lng: destination.lng, lat: destination.lat } : null;
      })
      .filter((point): point is MapPoint => Boolean(point));
  }, [tours, destinations]);

  // Create the MapLibre map once (lazy-loaded).
  React.useEffect(() => {
    const container = mapContainer.current;
    if (!container) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;
    void (async () => {
      try {
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !container) return;
        moduleRef.current = maplibregl;
        // The bundler cannot resolve MapLibre's own worker URL, so the worker
        // file ships in `public/maplibre/` and is registered explicitly.
        maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
        map = new maplibregl.Map({
          container,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                attribution:
                  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
              },
            },
            layers: [{ id: "osm", type: "raster", source: "osm" }],
          },
          center: [40, 25],
          zoom: 1.2,
          attributionControl: { compact: true },
        });
        mapRef.current = map;
        map.on("load", () => {
          if (!cancelled) setReady(true);
        });
      } catch {
        // WebGL or chunk unavailable: the styled fallback below stays usable.
      }
    })();
    return () => {
      cancelled = true;
      for (const entry of markersRef.current.values()) entry.marker.remove();
      markersRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers and fit the view whenever the visible tours change.
  React.useEffect(() => {
    const map = mapRef.current;
    const maplibregl = moduleRef.current;
    if (!ready || !map || !maplibregl) return;
    for (const entry of markersRef.current.values()) entry.marker.remove();
    markersRef.current.clear();

    for (const point of points) {
      const element = document.createElement("button");
      element.type = "button";
      element.dataset.tourId = point.tour.id;
      element.textContent = formatPrice(point.tour.basePriceCents, { locale });
      element.setAttribute(
        "aria-label",
        `${fa ? point.tour.title.fa : point.tour.title.en} — ${formatPrice(point.tour.basePriceCents, { locale })}`,
      );
      element.className = MARKER_BASE;
      element.addEventListener("mouseenter", () => handlersRef.current.onHover(point.tour.id));
      element.addEventListener("mouseleave", () => handlersRef.current.onHover(null));
      element.addEventListener("focus", () => handlersRef.current.onHover(point.tour.id));
      element.addEventListener("blur", () => handlersRef.current.onHover(null));
      element.addEventListener("click", () => handlersRef.current.onQuickView(point.tour));
      const marker = new maplibregl.Marker({ element }).setLngLat([point.lng, point.lat]).addTo(map);
      markersRef.current.set(point.tour.id, { marker, element });
    }

    const fit = () => {
      if (points.length === 0) return;
      const bounds = new maplibregl.LngLatBounds();
      for (const point of points) bounds.extend([point.lng, point.lat]);
      if (points.length === 1) {
        map.jumpTo({ center: [points[0]!.lng, points[0]!.lat], zoom: 4 });
      } else {
        map.fitBounds(bounds, { padding: 64, maxZoom: 5, duration: 0 });
      }
    };
    fitRef.current = fit;
    fit();
  }, [ready, points, locale, fa]);

  // Highlight the active marker (MapLibre owns these DOM nodes, not React).
  React.useEffect(() => {
    const root = mapContainer.current;
    if (!root) return;
    for (const element of root.querySelectorAll<HTMLButtonElement>("button[data-tour-id]")) {
      const active = element.dataset.tourId === activeId;
      element.className = active ? `${MARKER_BASE} ${MARKER_ACTIVE}` : MARKER_BASE;
    }
  }, [activeId, ready, points]);

  const zoomIn = () => {
    if (ready && mapRef.current) mapRef.current.zoomIn();
    else setFallbackZoom((value) => Math.min(2, value + 0.2));
  };
  const zoomOut = () => {
    if (ready && mapRef.current) mapRef.current.zoomOut();
    else setFallbackZoom((value) => Math.max(0.6, value - 0.2));
  };
  const reset = () => {
    if (ready && mapRef.current) fitRef.current();
    else setFallbackZoom(1);
  };

  return (
    <div className="sticky top-24 h-[calc(100vh-8rem)] overflow-hidden rounded-[var(--radius-card)] border border-border bg-muted">
      <div
        ref={mapContainer}
        role="region"
        aria-label={fa ? "نقشهٔ تورها" : "Tours map"}
        className={cn("absolute inset-0", !ready && "invisible")}
      />

      {!ready ? (
        <div className="absolute inset-0">
          <div className="topo absolute inset-0" aria-hidden="true" />
          <div
            className="absolute inset-0 origin-center"
            style={{ transform: `scale(${fallbackZoom})` }}
          >
            {points.map((point) => {
              const active = point.tour.id === activeId;
              return (
                <button
                  key={point.tour.id}
                  type="button"
                  onMouseEnter={() => onHover(point.tour.id)}
                  onMouseLeave={() => onHover(null)}
                  onFocus={() => onHover(point.tour.id)}
                  onClick={() => onQuickView(point.tour)}
                  style={{
                    left: `${((point.lng + 180) / 360) * 100}%`,
                    top: `${((90 - point.lat) / 180) * 100}%`,
                  }}
                  className={cn("absolute -translate-x-1/2 -translate-y-1/2", MARKER_BASE, active && MARKER_ACTIVE)}
                  aria-label={`${fa ? point.tour.title.fa : point.tour.title.en} — ${formatPrice(point.tour.basePriceCents, { locale })}`}
                >
                  {formatPrice(point.tour.basePriceCents, { locale })}
                </button>
              );
            })}
          </div>
          <div className="absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">
            <MapIcon className="size-3" aria-hidden="true" />
            {fa ? "نقشهٔ تعاملی" : "Interactive map"}
          </div>
        </div>
      ) : null}

      <div className="absolute bottom-3 end-3 flex flex-col gap-1">
        <button
          type="button"
          onClick={zoomIn}
          aria-label={fa ? "بزرگ‌نمایی" : "Zoom in"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={zoomOut}
          aria-label={fa ? "کوچک‌نمایی" : "Zoom out"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label={fa ? "بازنشانی" : "Reset"}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted"
        >
          <Crosshair className="size-4" aria-hidden="true" />
        </button>
      </div>

      <p className="sr-only">{t("results", { count: tours.length })}</p>
    </div>
  );
}
