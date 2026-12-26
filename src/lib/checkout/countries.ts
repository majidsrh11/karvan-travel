/**
 * A deliberately small country list for the traveller and billing forms.
 *
 * The brief does not ask for every ISO country, and a 250-row list would be
 * noise in the demo; these are the origins and destinations Karvan actually
 * sells. Each row carries both names because the select is rendered in `en` and
 * `fa` from the same data.
 */
export interface CountryOption {
  code: string;
  en: string;
  fa: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: "IR", en: "Iran", fa: "ایران" },
  { code: "AE", en: "United Arab Emirates", fa: "امارات متحدهٔ عربی" },
  { code: "TR", en: "Türkiye", fa: "ترکیه" },
  { code: "GB", en: "United Kingdom", fa: "بریتانیا" },
  { code: "US", en: "United States", fa: "ایالات متحده" },
  { code: "DE", en: "Germany", fa: "آلمان" },
  { code: "FR", en: "France", fa: "فرانسه" },
  { code: "IT", en: "Italy", fa: "ایتالیا" },
  { code: "ES", en: "Spain", fa: "اسپانیا" },
  { code: "NL", en: "Netherlands", fa: "هلند" },
  { code: "CA", en: "Canada", fa: "کانادا" },
  { code: "AU", en: "Australia", fa: "استرالیا" },
  { code: "JP", en: "Japan", fa: "ژاپن" },
  { code: "IN", en: "India", fa: "هند" },
  { code: "MA", en: "Morocco", fa: "مراکش" },
  { code: "UZ", en: "Uzbekistan", fa: "ازبکستان" },
  { code: "GE", en: "Georgia", fa: "گرجستان" },
  { code: "OM", en: "Oman", fa: "عمان" },
  { code: "QA", en: "Qatar", fa: "قطر" },
  { code: "SA", en: "Saudi Arabia", fa: "عربستان سعودی" },
];

export function countryName(code: string, locale: string): string {
  const found = COUNTRIES.find((country) => country.code === code);
  if (!found) return code;
  return locale === "fa" ? found.fa : found.en;
}
