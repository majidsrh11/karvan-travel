"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Globe } from "lucide-react";
import { KarvanImage } from "@/components/media/karvan-image";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Region } from "@/lib/schemas";

export interface GlobeDestination {
  id: string;
  slug: string;
  name: { en: string; fa: string };
  country: { en: string; fa: string };
  region: Region;
  lat: number;
  lng: number;
  image: string;
  from?: number;
}

type RegionFilter = Region | "all";

const REGIONS: Region[] = ["asia", "europe", "mena", "africa", "americas", "oceania"];

/** Globe centre per region, [lat, lng], so the visible hemisphere shows that region. */
const REGION_CENTER: Record<RegionFilter, { lat: number; lng: number }> = {
  all: { lat: 22, lng: 45 },
  asia: { lat: 30, lng: 100 },
  europe: { lat: 48, lng: 15 },
  mena: { lat: 25, lng: 45 },
  africa: { lat: 5, lng: 20 },
  americas: { lat: 15, lng: -80 },
  oceania: { lat: -25, lng: 140 },
};

const SVG_SIZE = 400;
const CENTER = SVG_SIZE / 2;
const RADIUS = 170;
const RAD = Math.PI / 180;

/** Orthographic projection onto a sphere centred on `center`. */
function project(lat: number, lng: number, center: { lat: number; lng: number }) {
  const phi = lat * RAD;
  const lambda = lng * RAD;
  const phi0 = center.lat * RAD;
  const lambda0 = center.lng * RAD;
  const cosc =
    Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);
  const x = Math.cos(phi) * Math.sin(lambda - lambda0);
  const y =
    Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);
  return { x, y, visible: cosc >= 0.02 };
}

function graticulePath(points: { lat: number; lng: number }[], center: { lat: number; lng: number }) {
  let d = "";
  let pen = false;
  for (const point of points) {
    const p = project(point.lat, point.lng, center);
    if (!p.visible) {
      pen = false;
      continue;
    }
    const px = CENTER + p.x * RADIUS;
    const py = CENTER - p.y * RADIUS;
    d += `${pen ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)} `;
    pen = true;
  }
  return d.trim();
}

/**
 * Home destination explorer (brief §8.1 item 4, §12 row 6). A lightweight SVG
 * globe (orthographic projection, no new dependency) replaces the old card rail:
 * region tabs move the globe centre and filter the cards, and clicking a dot
 * selects that destination. No ambient animation loop, so reduced-motion and
 * the strict motion audit stay clean.
 */
export function GlobeExplorer({ destinations }: { destinations: GlobeDestination[] }) {
  const locale = useLocale();
  const fa = locale === "fa";
  const t = useTranslations("homeSections");
  const tn = useTranslations("nav");
  const [region, setRegion] = React.useState<RegionFilter>("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const presentRegions = React.useMemo(() => {
    const present = new Set(destinations.map((destination) => destination.region));
    return REGIONS.filter((item) => present.has(item));
  }, [destinations]);

  const center = REGION_CENTER[region];
  const visibleDestinations = React.useMemo(
    () =>
      destinations
        .filter((destination) => region === "all" || destination.region === region)
        .map((destination) => ({ destination, point: project(destination.lat, destination.lng, center) }))
        .filter((entry) => entry.point.visible)
        .sort((a, b) => b.point.y - a.point.y),
    [destinations, region, center],
  );

  const cards = destinations
    .filter((destination) => region === "all" || destination.region === region)
    .slice(0, 6);

  const selected = selectedId ? destinations.find((item) => item.id === selectedId) : undefined;

  const graticule = React.useMemo(() => {
    const lines: string[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      const points = Array.from({ length: 73 }, (_, index) => ({ lat, lng: -180 + index * 5 }));
      lines.push(graticulePath(points, center));
    }
    for (let lng = -180; lng < 180; lng += 45) {
      const points = Array.from({ length: 37 }, (_, index) => ({ lat: -90 + index * 5, lng }));
      lines.push(graticulePath(points, center));
    }
    return lines.filter(Boolean);
  }, [center]);

  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-overline text-primary">{t("explorer.overline")}</p>
            <h2 className="mt-2 font-display text-display-lg">{t("explorer.title")}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{t("explorer.body")}</p>

            <div className="mt-5 rounded-[var(--radius-card)] border border-border bg-card p-4">
              <div
                role="img"
                aria-label={t("explorer.globeLabel")}
                className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-full border border-primary/20 bg-[radial-gradient(circle_at_35%_30%,var(--primary-soft),var(--card)_70%)]"
              >
                <svg viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} className="absolute inset-0 size-full" aria-hidden="true">
                  <defs>
                    <radialGradient id="globe-shade" cx="35%" cy="30%" r="75%">
                      <stop offset="0%" stopColor="var(--card)" stopOpacity="0.55" />
                      <stop offset="70%" stopColor="var(--card)" stopOpacity="0" />
                      <stop offset="100%" stopColor="var(--night)" stopOpacity="0.18" />
                    </radialGradient>
                  </defs>
                  <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="url(#globe-shade)" />
                  {graticule.map((d, index) => (
                    <path
                      key={index}
                      d={d}
                      fill="none"
                      stroke="var(--primary)"
                      strokeOpacity="0.22"
                      strokeWidth="1"
                    />
                  ))}
                  <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="1.5" />
                </svg>

                {visibleDestinations.map(({ destination, point }) => {
                  const active = selectedId === destination.id;
                  return (
                    <button
                      key={destination.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={fa ? destination.name.fa : destination.name.en}
                      onClick={() => setSelectedId(destination.id)}
                      style={{
                        left: `${((CENTER + point.x * RADIUS) / SVG_SIZE) * 100}%`,
                        top: `${((CENTER - point.y * RADIUS) / SVG_SIZE) * 100}%`,
                      }}
                      className={cn(
                        "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow-sm transition-[transform,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                        active ? "size-4 bg-accent" : "size-3 bg-primary hover:scale-125",
                      )}
                    />
                  );
                })}
              </div>

              <div className="mt-3 flex min-h-[62px] items-center justify-between gap-3 border-t border-border pt-3">
                {selected ? (
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg leading-tight">
                      {fa ? selected.name.fa : selected.name.en}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {fa ? selected.country.fa : selected.country.en}
                    </p>
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Globe className="size-3.5" aria-hidden="true" />
                    {t("explorer.globeHint")}
                  </p>
                )}
                {selected ? (
                  <Link
                    href={`/destinations/${selected.slug}`}
                    className="shrink-0 font-sans text-xs font-semibold text-primary hover:underline"
                  >
                    {t("explorer.openDestination")} →
                  </Link>
                ) : null}
              </div>
            </div>

            <Link
              href={region === "all" ? "/destinations" : `/destinations?region=${region}`}
              className="mt-5 inline-flex font-sans text-sm font-semibold text-primary hover:underline"
            >
              {t("explorer.viewAll")} →
            </Link>
          </div>

          <div>
            <div role="group" aria-label={t("explorer.overline")} className="mb-4 flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={region === "all"}
                onClick={() => {
                  setRegion("all");
                  setSelectedId(null);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  region === "all"
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {fa ? "همه" : "All"}
              </button>
              {presentRegions.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={region === item}
                  onClick={() => {
                    setRegion(item);
                    setSelectedId(null);
                  }}
                  className={cn(
                    "rounded-full border px-3 py-1 font-sans text-xs",
                    region === item
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-muted-foreground hover:border-foreground/30",
                  )}
                >
                  {tn(`regions.${item}` as never)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {cards.map((destination) => (
                <Link
                  key={destination.id}
                  href={`/destinations/${destination.slug}`}
                  onMouseEnter={() => setSelectedId(destination.id)}
                  className={cn(
                    "group relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] border bg-muted",
                    selectedId === destination.id ? "border-primary" : "border-transparent",
                  )}
                >
                  <KarvanImage
                    id={destination.image}
                    locale={locale}
                    fill
                    sizes="(max-width: 640px) 50vw, 22vw"
                    className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(8,17,24,0.86)_100%)]" />
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="font-display text-base leading-tight">
                      {fa ? destination.name.fa : destination.name.en}
                    </p>
                    <p className="text-[11px] text-white/70">
                      {destination.from !== undefined
                        ? formatPrice(destination.from, { locale })
                        : fa
                          ? destination.country.fa
                          : destination.country.en}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
