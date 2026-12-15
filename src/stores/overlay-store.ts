"use client";

import { create } from "zustand";

interface OverlayState {
  paletteOpen: boolean;
  conciergeOpen: boolean;
  demoOpen: boolean;
  mobileMenuOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  setConciergeOpen: (open: boolean) => void;
  setDemoOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
}

/**
 * Which global overlay is open. Kept out of component state because the header,
 * the palette hotkeys, the concierge button and the mobile menu all need to
 * open each other (brief §7.3–7.4).
 */
export const useOverlayStore = create<OverlayState>((set) => ({
  paletteOpen: false,
  conciergeOpen: false,
  demoOpen: false,
  mobileMenuOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen, mobileMenuOpen: false }),
  setConciergeOpen: (conciergeOpen) => set({ conciergeOpen }),
  setDemoOpen: (demoOpen) => set({ demoOpen }),
  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
}));
