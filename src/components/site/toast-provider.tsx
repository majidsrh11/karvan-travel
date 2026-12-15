"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";

/**
 * Branded toasts (brief §7.6) — sonner with the Karvan tokens instead of its
 * defaults, and the current theme so dark mode matches the app.
 */
export function ToastProvider() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-center"
      toastOptions={{
        classNames: {
          toast:
            "rounded-[var(--radius-control)] border border-border bg-popover text-foreground shadow-lg font-sans",
          title: "text-sm font-semibold",
          description: "text-xs text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-foreground",
        },
      }}
    />
  );
}
