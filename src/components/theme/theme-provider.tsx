"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Dark mode (class strategy) + no flash. `data-theme` (the brand preset)
 * is a separate attribute managed by <ThemePresetProvider>, so next-themes'
 * `attribute="class"` never touches it.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
