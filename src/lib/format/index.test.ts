import { describe, expect, it } from "vitest";
import { formatDate, formatNumber, formatPrice, convertFromUsdCents, getCurrency } from "./index";

describe("currency conversion", () => {
  it("treats USD as the base unit", () => {
    expect(convertFromUsdCents(100_00, "USD")).toBe(100);
  });

  it("converts to the display currency using the mock rate table", () => {
    const eur = getCurrency("EUR").rate;
    expect(convertFromUsdCents(100_00, "EUR")).toBeCloseTo(100 * eur, 5);
  });

  it("falls back to USD for an unknown code", () => {
    expect(getCurrency("XXX").code).toBe("USD");
  });
});

describe("formatPrice", () => {
  it("formats an English USD price with a currency symbol", () => {
    const result = formatPrice(428_000, { locale: "en", currency: "USD" });
    expect(result).toContain("4,280");
  });

  it("formats a Persian price in toman with Persian digits", () => {
    const result = formatPrice(428_000, { locale: "fa", currency: "IRT" });
    // Persian locale emits Persian-Indic digits and the تومان label.
    expect(result).toMatch(/[۰-۹]/);
    expect(result).toContain("تومان");
  });

  it("defaults to the locale's currency when none is passed", () => {
    expect(formatPrice(100_00, { locale: "en" })).toContain("$");
    expect(formatPrice(100_00, { locale: "fa" })).toContain("تومان");
  });
});

describe("formatNumber", () => {
  it("uses Persian digits for the Persian locale", () => {
    expect(formatNumber(1480, "fa")).toMatch(/[۰-۹]/);
  });

  it("groups thousands for English", () => {
    expect(formatNumber(1480, "en")).toBe("1,480");
  });
});

describe("formatDate", () => {
  it("uses the Gregorian calendar for English", () => {
    expect(formatDate("2027-04-04", "en", { style: "short" })).toContain("4/4/27");
  });

  it("uses the Persian calendar for Persian by default", () => {
    const result = formatDate("2027-04-04", "fa", { style: "short" });
    // 4 April 2027 is 15 Farvardin 1406.
    expect(result).toMatch(/[۰-۹]/);
    expect(result).toContain("۱۴۰۶");
  });

  it("lets the caller override the calendar", () => {
    const result = formatDate("2027-04-04", "fa", { calendar: "gregory", style: "short" });
    expect(result).toContain("۲۰۲۷");
  });
});
