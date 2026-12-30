import Image from "next/image";
import meta from "@/lib/mock/image-meta.json";
import { cn } from "@/lib/cn";

export interface ImageMetaEntry {
  id: string;
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  dominantColor: string;
  focalPoint: { x: number; y: number };
  alt: { en: string; fa: string };
  credit: {
    author: string;
    license: string;
    licenseUrl: string;
    sourceUrl: string;
  };
}

const META = new Map((meta as ImageMetaEntry[]).map((entry) => [entry.id, entry]));

export function getImageMeta(id: string): ImageMetaEntry | undefined {
  return META.get(id);
}

export interface KarvanImageProps {
  /** Manifest slot id, e.g. `dest-kyoto-cover`. */
  id: string;
  locale: string;
  className?: string;
  sizes?: string;
  /** Only the hero should pass this (brief §14). */
  priority?: boolean;
  /** Override the manifest alt text when the surrounding copy is more specific. */
  alt?: string;
  fill?: boolean;
  aspect?: string;
  /** next/image quality (55 or 75, see next.config.ts). */
  quality?: number;
}

/**
 * Wrapper over `next/image` that applies the blur placeholder, dominant-colour
 * background, focal-point `object-position`, responsive `sizes` and the
 * localised alt text — so no page ever renders a grey box (brief §6.4).
 */
export function KarvanImage({
  id,
  locale,
  className,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  priority = false,
  alt,
  fill = false,
  aspect,
  quality = 75,
}: KarvanImageProps) {
  const entry = META.get(id);
  const altText = alt ?? (entry ? (locale === "fa" ? entry.alt.fa : entry.alt.en) : "");

  // A slot with no file yet renders a branded placeholder, never a broken image
  // (see docs/IMAGES.md — some slots are filled in Phase 8).
  if (!entry) {
    return (
      <div
        role={altText ? "img" : undefined}
        aria-label={altText || undefined}
        aria-hidden={altText ? undefined : true}
        className={cn(
          "topo flex items-center justify-center bg-muted text-[11px] font-medium text-muted-foreground",
          aspect,
          className,
        )}
        style={{
          background:
            "linear-gradient(135deg, color-mix(in oklch, var(--primary) 12%, var(--muted)) 0%, var(--muted) 100%)",
        }}
      >
        <svg viewBox="0 0 32 32" className="size-6 opacity-50" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 24c5-10 9-10 12-4s7 6 12-8" strokeLinecap="round" />
          <circle cx="16" cy="18" r="2" fill="currentColor" stroke="none" />
        </svg>
      </div>
    );
  }

  return (
    <Image
      src={entry.src}
      alt={altText}
      width={fill ? undefined : entry.width}
      height={fill ? undefined : entry.height}
      fill={fill}
      sizes={sizes}
      quality={quality}
      priority={priority}
      placeholder="blur"
      blurDataURL={entry.blurDataURL}
      className={cn("object-cover", className)}
      style={{
        objectPosition: `${entry.focalPoint.x * 100}% ${entry.focalPoint.y * 100}%`,
        backgroundColor: entry.dominantColor,
      }}
    />
  );
}
