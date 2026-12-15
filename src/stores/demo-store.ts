"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DemoTradingRole = "guest" | "traveler" | "admin";

interface DemoState {
  role: DemoTradingRole;
  /** Comparison tray holds up to three tour ids (brief §7.6). */
  compareIds: string[];
  setRole: (role: DemoTradingRole) => void;
  toggleCompare: (tourId: string) => void;
  clearCompare: () => void;
}

const MAX_COMPARE = 3;

/** Demo-only client state: the role switcher and the compare tray. */
export const useDemoStore = create<DemoState>()(
  persist(
    (set) => ({
      role: "guest",
      compareIds: [],
      setRole: (role) => set({ role }),
      toggleCompare: (tourId) =>
        set((state) => {
          if (state.compareIds.includes(tourId)) {
            return { compareIds: state.compareIds.filter((id) => id !== tourId) };
          }
          return { compareIds: [...state.compareIds, tourId].slice(-MAX_COMPARE) };
        }),
      clearCompare: () => set({ compareIds: [] }),
    }),
    { name: "karvan-demo" },
  ),
);

export { MAX_COMPARE };
