import { defineRouting } from "next-intl/routing";

export const locales = ["en", "fa"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Text direction per locale. Arabic (`ar`) slots in here when added. */
export const localeDirection: Record<Locale, "ltr" | "rtl"> = {
  en: "ltr",
  fa: "rtl",
};

export const routing = defineRouting({
  locales,
  defaultLocale,
  // `/` is English, `/fa` is Persian; English never shows a prefix.
  localePrefix: "as-needed",
});
