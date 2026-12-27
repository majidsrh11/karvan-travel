import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Admin (ops console) group layout. Deliberately reads no params, headers or
 * translations (L-020) — the client `<AdminShell>` owns the session gate,
 * sidebar and top bar, so pages beneath stay prerenderable.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}