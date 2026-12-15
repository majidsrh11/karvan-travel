"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CurrencyCode } from "@/lib/format";

interface CurrencyState {
  /** Display currency; null means "follow the locale default". */
  currency: CurrencyCode | null;
  setCurrency: (currency: CurrencyCode | null) => void;
}

/** Currency choice (brief §4), persisted so a reload keeps it. */
export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      currency: null,
      setCurrency: (currency) => set({ currency }),
    }),
    { name: "karvan-currency" },
  ),
);
