import type { CurrencyRate } from "@/lib/schemas";

/**
 * Mock exchange rates — units per 1 USD. USD is 1. Rates are display-only;
 * the real adapter would fetch them. IRT is the Iranian rial quoted in
 * tomans by convention on the site (1 USD ≈ 92,000 IRT at the time of writing).
 */
export const CURRENCIES: CurrencyRate[] = [
  { code: "USD", rate: 1, symbol: "$", label: { en: "US dollar", fa: "دلار آمریکا" } },
  { code: "EUR", rate: 0.92, symbol: "€", label: { en: "Euro", fa: "یورو" } },
  { code: "GBP", rate: 0.79, symbol: "£", label: { en: "British pound", fa: "پوند انگلیس" } },
  { code: "AED", rate: 3.67, symbol: "د.إ", label: { en: "UAE dirham", fa: "درهم امارات" } },
  { code: "TRY", rate: 34.2, symbol: "₺", label: { en: "Turkish lira", fa: "لیر ترکیه" } },
  { code: "IRT", rate: 92000, symbol: "تومان", label: { en: "Iranian toman", fa: "تومان" } },
];

export type CurrencyCode = "USD" | "EUR" | "GBP" | "AED" | "TRY" | "IRT";

export const DEFAULT_CURRENCY: Record<string, CurrencyCode> = {
  en: "USD",
  fa: "IRT",
};

export function getCurrency(code: string): CurrencyRate {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

/**
 * Converts USD minor units to the target currency's major units.
 * IRT is displayed in tomans, so the rate above is already toman-based.
 */
export function convertFromUsdCents(cents: number, code: CurrencyCode): number {
  const rate = getCurrency(code).rate;
  return (cents / 100) * rate;
}

export interface PriceFormatOptions {
  locale: string;
  currency?: CurrencyCode;
  /** Hide the decimals for whole amounts (default true). */
  compactDecimals?: boolean;
}

/**
 * Formats a USD-minor-unit price in the given currency and locale.
 * Persian locale gets Persian digits (Intl handles it); the currency
 * itself is rounded to whole units for Toman (no minor unit in practice).
 */
export function formatPrice(
  cents: number,
  { locale, currency, compactDecimals = true }: PriceFormatOptions,
): string {
  const code = currency ?? (locale === "fa" ? "IRT" : "USD");
  const amount = convertFromUsdCents(cents, code);
  const intlLocale = locale === "fa" ? "fa-IR" : "en-US";

  // IRT is quoted in tomans (1 toman = 10 rial). Intl would render the IRR
  // currency as "ریال", so the toman amount is formatted as a plain number and
  // labelled here. Persian gets Persian-Indic digits automatically.
  if (code === "IRT") {
    const toman = new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 0,
    }).format(amount);
    return locale === "fa" ? `${toman} تومان` : `${toman} toman`;
  }

  const digits = compactDecimals ? 0 : 2;
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount);
}

/** Formats a plain number with locale digits and tabular grouping. */
export function formatNumber(
  value: number,
  locale: string,
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", options).format(value);
}

/** Relative label like "3 days ago" / "۳ روز پیش" using Intl. */
export function formatRelative(
  iso: string,
  locale: string,
  now: Date = new Date(),
): string {
  const then = new Date(iso);
  const diffSec = Math.round((then.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    numeric: "auto",
  });
  const abs = Math.abs(diffSec);
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSec / (86400 * 30)), "month");
  return rtf.format(Math.round(diffSec / (86400 * 365)), "year");
}

/**
 * Formats a YYYY-MM-DD date. `fa` uses the Persian (Jalali) calendar by
 * default; a user preference can override it to Gregorian.
 */
export function formatDate(
  isoDate: string,
  locale: string,
  options: { calendar?: "gregory" | "persian"; style?: "short" | "long" } = {},
): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const calendar = options.calendar ?? (locale === "fa" ? "persian" : "gregory");
  const style = options.style ?? "long";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    calendar,
    dateStyle: style,
    timeZone: "UTC",
  } as Intl.DateTimeFormatOptions).format(date);
}
