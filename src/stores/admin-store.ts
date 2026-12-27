"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminRange } from "@/lib/schemas/admin";

/**
 * Console preferences (brief §10.1): the collapsed sidebar, the date-range
 * context and the compare toggle are remembered between visits. `persist`
 * reads localStorage on the client only, so no effect writes state during
 * render (L-008).
 */
interface AdminUiState {
  collapsed: boolean;
  range: AdminRange;
  compare: boolean;
  toggleCollapsed: () => void;
  setRange: (range: AdminRange) => void;
  setCompare: (compare: boolean) => void;
}

export const useAdminUi = create<AdminUiState>()(
  persist(
    (set) => ({
      collapsed: false,
      range: "30d",
      compare: true,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
      setRange: (range) => set({ range }),
      setCompare: (compare) => set({ compare }),
    }),
    { name: "karvan-admin-ui" },
  ),
);
