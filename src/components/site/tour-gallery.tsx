"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { KarvanImage } from "@/components/media/karvan-image";
import { cn } from "@/lib/cn";

/**
 * Fullscreen gallery lightbox (brief §8.3). Keyboard: Escape closes, arrows move,
 * and focus returns to the trigger. The trigger shows the real photo count, which
 * is why the label is not just "view gallery".
 */
export function TourGallery({
  images,
  locale,
  showAllLabel,
}: {
  images: string[];
  locale: string;
  showAllLabel: string;
}) {
  const t = useTranslations("gallery");
  const [open, setOpen] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const trigger = React.useRef<HTMLButtonElement>(null);

  const close = React.useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);

  React.useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") setIndex((value) => (value + 1) % images.length);
      if (event.key === "ArrowLeft") setIndex((value) => (value - 1 + images.length) % images.length);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, images.length, close]);

  if (images.length === 0) return null;

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-4 sm:grid-rows-2">
        <button
          type="button"
          ref={trigger}
          onClick={() => {
            setIndex(0);
            setOpen(true);
          }}
          className="group relative aspect-[16/10] overflow-hidden rounded-[var(--radius-media)] bg-muted sm:col-span-2 sm:row-span-2 sm:aspect-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <span className="sr-only">{`${t("label")} 1`}</span>
          <KarvanImage id={images[0]} locale={locale} fill priority sizes="(max-width: 640px) 100vw, 50vw" />
        </button>
        {images.slice(1, 4).map((image) => (
          <button
            key={image}
            type="button"
            onClick={() => {
              setIndex(images.indexOf(image));
              setOpen(true);
            }}
            className="relative hidden aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-muted sm:block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <span className="sr-only">{`${t("label")} ${images.indexOf(image) + 1}`}</span>
            <KarvanImage id={image} locale={locale} fill sizes="25vw" />
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 font-sans text-xs font-semibold hover:border-primary hover:text-primary"
      >
        {showAllLabel.replace("{count}", String(images.length))}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("label")}
          className="fixed inset-0 z-[60] flex flex-col bg-[color:color-mix(in_oklch,var(--night)_96%,transparent)]"
        >
          <div className="flex items-center justify-between px-4 py-3 text-night-foreground">
            <p className="font-sans text-xs tabular">
              {index + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="inline-flex size-10 items-center justify-center rounded-full border border-white/25 text-night-foreground hover:bg-white/10"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-6">
            <div className="relative h-full w-full max-w-5xl">
              <KarvanImage id={images[index]} locale={locale} fill sizes="100vw" className="object-contain" />
            </div>

            <button
              type="button"
              onClick={() => setIndex((value) => (value - 1 + images.length) % images.length)}
              aria-label={t("previous")}
              className="absolute start-2 inline-flex size-11 items-center justify-center rounded-full border border-white/25 text-night-foreground hover:bg-white/10 rtl:rotate-180"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((value) => (value + 1) % images.length)}
              aria-label={t("next")}
              className="absolute end-2 inline-flex size-11 items-center justify-center rounded-full border border-white/25 text-night-foreground hover:bg-white/10 rtl:rotate-180"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto px-4 pb-4">
            {images.map((image, thumbIndex) => (
              <button
                key={image}
                type="button"
                onClick={() => setIndex(thumbIndex)}
                aria-label={`${thumbIndex + 1}`}
                aria-current={thumbIndex === index}
                className={cn(
                  "relative size-16 shrink-0 overflow-hidden rounded-md border-2",
                  thumbIndex === index ? "border-accent" : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                <KarvanImage id={image} locale={locale} fill sizes="64px" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
