"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminBookingFilters } from "@/lib/schemas/admin";

/**
 * Saved views for the bookings list (brief §10.2). A view is only filter JSON,
 * so the list stays the single source of truth for what a view shows. Persisted
 * per browser; `persist` reads localStorage on the client only (L-008).
 */
export interface SavedBookingView {
  id: string;
  name: string;
  filters: AdminBookingFilters;
  /** Pinned views sort first and stay marked in the views rail. */
  pinned?: boolean;
}

interface AdminBookingsUiState {
  savedViews: SavedBookingView[];
  hiddenColumns: string[];
  addSavedView: (name: string, filters: AdminBookingFilters) => SavedBookingView;
  removeSavedView: (id: string) => void;
  togglePinnedView: (id: string) => void;
  toggleColumn: (key: string) => void;
  resetColumns: () => void;
}

export const useAdminBookingsUi = create<AdminBookingsUiState>()(
  persist(
    (set) => ({
      savedViews: [],
      hiddenColumns: [],
      toggleColumn: (key) =>
        set((state) => ({
          hiddenColumns: state.hiddenColumns.includes(key)
            ? state.hiddenColumns.filter((item) => item !== key)
            : [...state.hiddenColumns, key],
        })),
      resetColumns: () => set({ hiddenColumns: [] }),
      addSavedView: (name, filters) => {
        const view: SavedBookingView = {
          id: `view-${Date.now().toString(36)}`,
          name: name.trim(),
          filters,
          pinned: false,
        };
        set((state) => ({ savedViews: [...state.savedViews, view] }));
        return view;
      },
      togglePinnedView: (id) =>
        set((state) => ({
          savedViews: state.savedViews.map((view) =>
            view.id === id ? { ...view, pinned: !view.pinned } : view,
          ),
        })),
      removeSavedView: (id) =>
        set((state) => ({ savedViews: state.savedViews.filter((view) => view.id !== id) })),
    }),
    { name: "karvan-admin-bookings" },
  ),
);
