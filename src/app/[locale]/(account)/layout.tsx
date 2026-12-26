import type { ReactNode } from "react";
import { AccountShell } from "@/components/account/account-shell";

/**
 * Traveler-area group layout. It deliberately reads no params, headers or
 * translations (L-020) — the client `<AccountShell>` owns the session gate,
 * sidebar and top bar, so every page beneath can stay statically prerenderable.
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
