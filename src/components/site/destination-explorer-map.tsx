"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Map as MapIcon, Plus, Minus, Crosshair } from "lucide-react";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { cn } from "@/lib/cn";
import type { Region } from "@/lib/schemas";

export interface ExplorerDestination {
  id: string;
  slug: string;
  name: { en: string; fa: string };
  country: { en: string; fa: string };
  region: Region;
  lat: number;
  lng: number;
}

const REGIONS: Region[] = ["asia", "europe", "mena", "africa", "americas", "oceania"];

const MARKER_BASE =
  "rounded-full border px-2 py-1 font-sans text-[11px] font-semibold shadow-sm transition-[transform,background-color] border-border bg-card text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const MARKER_ACTIVE = "z-10 scale-110 border-primary bg-primary text-primary-foreground";

/**
 * Destinations explorer (row 8): region tabs filter the list, the map markers
 * and the URL together. The URL is the single source of truth (`?region=`), so
 * clicking a marker or a tab updates the server-rendered cards below, and the
 * map fits the active region's bounds. MapLibre is lazy-loaded like
 * `TourMapPanel`; a styled fallback keeps the markers clickable until it loads.
 */
export function DestinationExplorerMap({
  destinations,
  activeRegion,
}: {
  destinations: ExplorerDestination[];
  activeRegion?: Region;
}) {
  const locale = useLocale();
  const fa = locale === "fa";
  const t = useTranslations("destinations");
  const tn = useTranslations("nav");
  const router = useRouter();

  const [ready, setReady] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const mapContainer = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<MapLibreMap | null>(null);
  const moduleRef = React.useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = React.useRef(new Map<string, { marker: MapLibreMarker; element: HTMLButtonElement }>());
  const handlersRef = React.useRef<(destination: ExplorerDestination) => void>(() => undefined);
  const fitRef = React.useRef<() => void>(() => undefined);

  const visible = React.useMemo(
    () =>
      activeRegion
        ? destinations.filter((destination) => destination.region === activeRegion)
        : destinations,
    [destinations, activeRegion],
  );

  const presentRegions = React.useMemo(() => {
    const present = new Set(destinations.map((destination) => destination.region));
    return REGIONS.filter((region) => present.has(region));
  }, [destinations]);

  const selectDestination = React.useCallback(
    (destination: ExplorerDestination) => {
      setSelectedId(destination.id);
      if (destination.region !== activeRegion) {
        router.push(`/destinations?region=${destination.region}`);
      }
    },
    [activeRegion, router],
  );

  React.useEffect(() => {
    handlersRef.current = selectDestination;
  }, [selectDestination]);

  // Create the MapLibre map once (lazy-loaded, same worker setup as TourMapPanel).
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
    const markers = markersRef.current;
    return () => {
      cancelled = true;
      for (const entry of markers.values()) entry.marker.remove();
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers + bounds whenever the active region changes.
  React.useEffect(() => {
    const map = mapRef.current;
    const maplibregl = moduleRef.current;
    if (!ready || !map || !maplibregl) return;
    for (const entry of markersRef.current.values()) entry.marker.remove();
    markersRef.current.clear();

    for (const destination of visible) {
      const element = document.createElement("button");
      element.type = "button";
      element.dataset.destinationId = destination.id;
      element.textContent = fa ? destination.name.fa : destination.name.en;
      element.setAttribute("aria-label", fa ? destination.name.fa : destination.name.en);
      element.className = MARKER_BASE;
      element.addEventListener("click", () => handlersRef.current(destination));
      const marker = new maplibregl.Marker({ element })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
      markersRef.current.set(destination.id, { marker, element });
    }

    const fit = () => {
      if (visible.length === 0) return;
      const bounds = new maplibregl.LngLatBounds();
      for (const destination of visible) bounds.extend([destination.lng, destination.lat]);
      if (visible.length === 1) {
        map.jumpTo({ center: [visible[0]!.lng, visible[0]!.lat], zoom: 4 });
      } else {
        map.fitBounds(bounds, { padding: 56, maxZoom: 5, duration: 0 });
      }
    };
    fitRef.current = fit;
    fit();
  }, [ready, visible, fa]);

  // Highlight the selected marker (MapLibre owns these DOM nodes, not React).
  React.useEffect(() => {
    const root = mapContainer.current;
    if (!root) return;
    for (const element of root.querySelectorAll<HTMLButtonElement>("button[data-destination-id]")) {
      const active = element.dataset.destinationId === selectedId;
      element.className = active ? `${MARKER_BASE} ${MARKER_ACTIVE}` : MARKER_BASE;
    }
  }, [selectedId, ready, visible]);

  const selected = selectedId ? destinations.find((item) => item.id === selectedId) : undefined;

  const zoomIn = () => {
    if (ready && mapRef.current) mapRef.current.zoomIn();
  };
  const zoomOut = () => {
    if (ready && mapRef.current) mapRef.current.zoomOut();
  };
  const reset = () => {
    if (ready && mapRef.current) fitRef.current();
  };

  return (
    <div className="mb-8 flex flex-col gap-4">
      <nav aria-label={t("title")} className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={!activeRegion}
          onClick={() => router.push("/destinations")}
          className={cn(
            "rounded-full border px-3 py-1 font-sans text-xs",
            !activeRegion
              ? "border-primary bg-primary-soft text-primary"
              : "border-border text-muted-foreground hover:border-foreground/30",
          )}
        >
          {fa ? "همه" : "All"}
        </button>
        {presentRegions.map((region) => (
          <button
            key={region}
            type="button"
            aria-pressed={activeRegion === region}
            onClick={() => router.push(`/destinations?region=${region}`)}
            className={cn(
              "rounded-full border px-3 py-1 font-sans text-xs",
              activeRegion === region
                ? "border-primary bg-primary-soft text-primary"
                : "border-border text-muted-foreground hover:border-foreground/30",
            )}
          >
            {tn(`regions.${region}` as never)}
          </button>
        ))}
      </nav>

      <div className="relative h-[360px] overflow-hidden rounded-[var(--radius-card)] border border-border bg-muted sm:h-[420px]">
        <div
          ref={mapContainer}
          role="region"
          aria-label={t("mapLabel")}
          className={cn("absolute inset-0", !ready && "invisible")}
        />

        {!ready ? (
          <div className="absolute inset-0">
            <div className="topo absolute inset-0" aria-hidden="true" />
            {visible.map((destination) => (
              <button
                key={destination.id}
                type="button"
                onClick={() => selectDestination(destination)}
                style={{
                  left: `${((destination.lng + 180) / 360) * 100}%`,
                  top: `${((90 - destination.lat) / 180) * 100}%`,
                }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2",
                  MARKER_BASE,
                  selectedId === destination.id && MARKER_ACTIVE,
                )}
                aria-label={fa ? destination.name.fa : destination.name.en}
              >
                {fa ? destination.name.fa : destination.name.en}
              </button>
            ))}
            <div className="absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">
              <MapIcon className="size-3" aria-hidden="true" />
              {t("interactiveMap")}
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

        {selected ? (
          <div className="absolute bottom-3 start-3 max-w-[min(260px,70%)] rounded-[var(--radius-control)] border border-border bg-card/95 p-3 shadow-md">
            <p className="font-display text-lg leading-tight">
              {fa ? selected.name.fa : selected.name.en}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {fa ? selected.country.fa : selected.country.en}
            </p>
            <Link
              href={`/destinations/${selected.slug}`}
              className="mt-1 inline-block font-sans text-xs font-semibold text-primary hover:underline"
            >
              {t("openDestination")} →
            </Link>
          </div>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {t("showingCount", { count: visible.length })}
      </p>
    </div>
  );
}
