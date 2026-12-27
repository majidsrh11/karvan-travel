import { setRequestLocale } from "next-intl/server";
import { DashboardView } from "@/components/admin/dashboard-view";

/**
 * Dashboard shell. All reads happen in the client view behind the hydration
 * gate, so this page stays prerenderable and the layout reads no params (L-020).
 */
export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardView />;
}
