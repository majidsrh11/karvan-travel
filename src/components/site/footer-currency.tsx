"use client";

import { useLocale } from "next-intl";
import { CURRENCIES, type CurrencyCode } from "@/lib/format";
import { useCurrencyStore } from "@/stores/currency-store";

/** Compact currency selector for the footer bottom bar (brief §7.5, part 6). */
export function FooterCurrencySwitcher() {
  const locale = useLocale();
  const currency = useCurrencyStore((state) => state.currency);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const active = currency ?? (locale === "fa" ? "IRT" : "USD");

  return (
    <label className="inline-flex items-center gap-1">
      <span className="sr-only">Currency</span>
      <select
        value={active}
        onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
        className="rounded-md border border-white/20 bg-transparent px-2 py-1 font-sans text-xs text-night-foreground/80 hover:border-white/40 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {CURRENCIES.map((entry) => (
          <option key={entry.code} value={entry.code} className="text-foreground">
            {entry.code}
          </option>
        ))}
      </select>
    </label>
  );
}
