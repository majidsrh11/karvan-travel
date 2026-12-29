"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminDepartureFilters } from "@/lib/schemas/admin";

/** Saved views for the departures list; filter JSON only, like bookings. */
export interface SavedDepartureView {
  id: string;
  name: string;
  filters: AdminDepartureFilters;
}

interface AdminDeparturesUiState {
  savedViews: SavedDepartureView[];
  addSavedView: (name: string, filters: AdminDepartureFilters) => SavedDepartureView;
  removeSavedView: (id: string) => void;
}

export const useAdminDeparturesUi = create<AdminDeparturesUiState>()(
  persist(
    (set) => ({
      savedViews: [],
      addSavedView: (name, filters) => {
        const view: SavedDepartureView = {
          id: `dep-view-${Date.now().toString(36)}`,
          name: name.trim(),
          filters,
        };
        set((state) => ({ savedViews: [...state.savedViews, view] }));
        return view;
      },
      removeSavedView: (id) =>
        set((state) => ({ savedViews: state.savedViews.filter((view) => view.id !== id) })),
    }),
    { name: "karvan-admin-departures" },
  ),
);
