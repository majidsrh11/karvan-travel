"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecentlyViewedEntry {
  id: string;
  slug: string;
  title: { en: string; fa: string };
  href: string;
  viewedAt: number;
}

interface RecentlyViewedState {
  items: RecentlyViewedEntry[];
  add: (entry: Omit<RecentlyViewedEntry, "viewedAt">) => void;
  clear: () => void;
}

const MAX_ITEMS = 12;

/**
 * Recently viewed rail + command-palette section (brief §7.6). Newest first,
 * de-duplicated by id, capped so localStorage stays small.
 */
export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      items: [],
      add: (entry) =>
        set((state) => ({
          items: [
            { ...entry, viewedAt: Date.now() },
            ...state.items.filter((item) => item.id !== entry.id),
          ].slice(0, MAX_ITEMS),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "karvan-recently-viewed" },
  ),
);
