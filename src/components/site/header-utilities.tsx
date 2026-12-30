"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Heart, Scale, Check, ChevronDown } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCurrencyStore } from "@/stores/currency-store";
import { useDemoStore } from "@/stores/demo-store";
import { CURRENCIES, type CurrencyCode } from "@/lib/format";
import { LocaleSwitcher } from "@/components/theme/locale-switcher";
import { cn } from "@/lib/cn";

/**
 * Header utilities (brief §7.1): currency & language popover, wishlist and
 * compare counts. The avatar menu arrives with real auth in Phase 5; until
 * then `Sign in` is a real link to /login.
 */
export function HeaderUtilities({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("header");
  const locale = useLocale();
  const compareIds = useDemoStore((state) => state.compareIds);

  const iconClass = cn(
    "inline-flex size-9 items-center justify-center rounded-full",
    "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
    compact
      ? "text-white hover:bg-white/10"
      : "text-foreground/80 hover:bg-muted hover:text-foreground",
  );

  return (
    <div className="flex items-center gap-0.5">
      <Link href="/account/wishlist" aria-label={t("wishlist")} className={iconClass}>
        <Heart className="size-4" aria-hidden="true" />
      </Link>

      <Link href="/compare" aria-label={t("compare")} className={cn(iconClass, "relative")}>
        <Scale className="size-4" aria-hidden="true" />
        {compareIds.length > 0 ? (
          <span className="absolute -top-0.5 -end-0.5 inline-flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground tabular">
            {compareIds.length}
          </span>
        ) : null}
      </Link>

      <CurrencyLanguagePopover compact={compact} locale={locale} />
    </div>
  );
}

function CurrencyLanguagePopover({
  compact,
  locale,
}: {
  compact: boolean;
  locale: string;
}) {
  const t = useTranslations("header");
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const currency = useCurrencyStore((state) => state.currency);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const container = React.useRef<HTMLDivElement>(null);

  const active = (currency ?? (locale === "fa" ? "IRT" : "USD")) as CurrencyCode;

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const visible = CURRENCIES.filter((entry) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      entry.code.toLowerCase().includes(needle) ||
      entry.label.en.toLowerCase().includes(needle) ||
      entry.label.fa.includes(needle)
    );
  });

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${active} · ${t("currency")} · ${t("language")}`}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 font-sans text-xs font-semibold",
          "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          compact
            ? "border-white/30 text-white hover:bg-white/10"
            : "border-border bg-card text-foreground hover:bg-muted",
        )}
      >
        <span className="tabular">{active}</span>
        <ChevronDown
          className={cn("size-3 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t("currency")}
          className="absolute end-0 top-full z-50 mt-2 w-72 rounded-[var(--radius-card)] border border-border bg-popover p-3 shadow-xl"
        >
          <p className="mb-2 text-overline text-muted-foreground">{t("language")}</p>
          <LocaleSwitcher className="mb-3 inline-flex w-full items-center rounded-full border border-border bg-card p-0.5" />

          <p className="mb-2 text-overline text-muted-foreground">{t("currency")}</p>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("currency")}
            className="mb-2 w-full rounded-[var(--radius-control)] border border-input bg-card px-3 py-1.5 font-sans text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
          <ul className="max-h-56 space-y-0.5 overflow-y-auto">
            {visible.map((entry) => (
              <li key={entry.code}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency(entry.code as CurrencyCode);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start font-sans text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <span className="w-12 font-mono text-xs text-muted-foreground">{entry.code}</span>
                  <span className="flex-1">{locale === "fa" ? entry.label.fa : entry.label.en}</span>
                  {active === entry.code ? (
                    <Check className="size-3.5 text-primary" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            ))}
            {visible.length === 0 ? (
              <li className="px-2 py-1.5 text-sm text-muted-foreground">—</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
