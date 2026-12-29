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
export const DASHBOARD_WIDGETS = [
  "departures",
  "pipeline",
  "funnel",
  "channels",
  "destinations",
  "tours",
  "heatmap",
  "actions",
  "activity",
  "team",
] as const;
export type DashboardWidgetId = (typeof DASHBOARD_WIDGETS)[number];

/**
 * The saved order is only trusted for ids the build still knows, so a widget
 * removed in a later release never leaves a hole in the layout.
 */
function normalizeOrder(order: string[] | undefined): DashboardWidgetId[] {
  const known = new Set<string>(DASHBOARD_WIDGETS);
  const kept = (order ?? []).filter((id): id is DashboardWidgetId => known.has(id));
  const missing = DASHBOARD_WIDGETS.filter((id) => !kept.includes(id));
  return [...kept, ...missing];
}

/** Per-widget options saved by the configure dialog (title override, list length). */
export interface DashboardWidgetConfig {
  title?: string;
  limit?: number;
}

interface AdminUiState {
  collapsed: boolean;
  range: AdminRange;
  compare: boolean;
  widgetOrder: DashboardWidgetId[];
  hiddenWidgets: DashboardWidgetId[];
  widgetConfigs: Partial<Record<DashboardWidgetId, DashboardWidgetConfig>>;
  setWidgetConfig: (id: DashboardWidgetId, config: DashboardWidgetConfig) => void;
  toggleCollapsed: () => void;
  setRange: (range: AdminRange) => void;
  setCompare: (compare: boolean) => void;
  moveWidget: (id: DashboardWidgetId, direction: -1 | 1) => void;
  dropWidget: (fromId: DashboardWidgetId, toId: DashboardWidgetId) => void;
  toggleWidgetHidden: (id: DashboardWidgetId) => void;
  resetWidgets: () => void;
}

export const useAdminUi = create<AdminUiState>()(
  persist(
    (set, get) => ({
      collapsed: false,
      range: "30d",
      compare: true,
      widgetOrder: [...DASHBOARD_WIDGETS],
      hiddenWidgets: [],
      widgetConfigs: {},
      setWidgetConfig: (id, config) =>
        set((state) => {
          const next = { ...state.widgetConfigs };
          const title = config.title?.trim();
          const limit =
            config.limit && Number.isFinite(config.limit) && config.limit > 0
              ? Math.floor(config.limit)
              : undefined;
          if (!title && !limit) delete next[id];
          else next[id] = { ...(title ? { title } : {}), ...(limit ? { limit } : {}) };
          return { widgetConfigs: next };
        }),
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
      setRange: (range) => set({ range }),
      setCompare: (compare) => set({ compare }),
      moveWidget: (id, direction) => {
        const order = normalizeOrder(get().widgetOrder);
        const index = order.indexOf(id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= order.length) return;
        const next = [...order];
        [next[index], next[target]] = [next[target], next[index]];
        set({ widgetOrder: next });
      },
      dropWidget: (fromId, toId) => {
        if (fromId === toId) return;
        const order = normalizeOrder(get().widgetOrder);
        const from = order.indexOf(fromId);
        const to = order.indexOf(toId);
        if (from < 0 || to < 0) return;
        const next = order.filter((id) => id !== fromId);
        next.splice(to, 0, fromId);
        set({ widgetOrder: next });
      },
      toggleWidgetHidden: (id) =>
        set((state) => ({
          hiddenWidgets: state.hiddenWidgets.includes(id)
            ? state.hiddenWidgets.filter((item) => item !== id)
            : [...state.hiddenWidgets, id],
        })),
      resetWidgets: () =>
        set({ widgetOrder: [...DASHBOARD_WIDGETS], hiddenWidgets: [], widgetConfigs: {} }),
    }),
    {
      name: "karvan-admin-ui",
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AdminUiState>;
        return {
          ...current,
          ...saved,
          widgetOrder: normalizeOrder(saved.widgetOrder),
          hiddenWidgets: (saved.hiddenWidgets ?? []).filter((id): id is DashboardWidgetId =>
            (DASHBOARD_WIDGETS as readonly string[]).includes(id),
          ),
          widgetConfigs: Object.fromEntries(
            Object.entries(saved.widgetConfigs ?? {}).filter(([id]) =>
              (DASHBOARD_WIDGETS as readonly string[]).includes(id),
            ),
          ),
        };
      },
    },
  ),
);
