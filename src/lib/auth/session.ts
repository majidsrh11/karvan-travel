"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_ACCOUNTS } from "./validation";

export interface DemoSession {
  /** Which demo account signed in, so the shell can show the right nav. */
  role: "traveler" | "admin";
  email: string;
  name: string;
  /** Where the traveler goes after onboarding. */
  onboarded: boolean;
  /** Set by the two-factor page's "trust this device". */
  trustedDevice: boolean;
}

interface SessionState {
  session: DemoSession | null;
  signIn: (email: string, password: string) => DemoSession | null;
  signOut: () => void;
  completeOnboarding: () => void;
  trustDevice: () => void;
}

/**
 * Demo session, persisted so signing in on `/login` is still signed in when the
 * account shell arrives in Phase 6.
 *
 * There is no server-side auth in a template: `signIn` compares against the
 * `DEMO_ACCOUNTS` constants that the login page's demo chip advertises, and
 * returns `null` for anything else. That is honest for a demo and keeps the
 * failure path (the "wrong password" message) reachable.
 */
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      session: null,

      signIn: (email, password) => {
        const normalised = email.trim().toLowerCase();
        const traveller = DEMO_ACCOUNTS.traveler;
        const admin = DEMO_ACCOUNTS.admin;

        if (normalised === traveller.email && password === traveller.password) {
          const session: DemoSession = {
            role: "traveler",
            email: traveller.email,
            name: "Sara Ahmadi",
            onboarded: false,
            trustedDevice: false,
          };
          set({ session });
          return session;
        }

        if (normalised === admin.email && password === admin.password) {
          const session: DemoSession = {
            role: "admin",
            email: admin.email,
            name: "Daniel Farrokh",
            onboarded: true,
            trustedDevice: false,
          };
          set({ session });
          return session;
        }

        return null;
      },

      signOut: () => set({ session: null }),

      completeOnboarding: () =>
        set((state) =>
          state.session ? { session: { ...state.session, onboarded: true } } : state,
        ),

      trustDevice: () =>
        set((state) =>
          state.session ? { session: { ...state.session, trustedDevice: true } } : state,
        ),
    }),
    { name: "karvan-session" },
  ),
);
