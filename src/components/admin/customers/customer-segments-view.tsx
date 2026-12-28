"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/api/client";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminCustomerSegments } from "@/lib/schemas/admin";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  useAdminQuery,
} from "../ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function CustomerSegmentsView() {
  const t = useTranslations("admin.customers");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const query = useAdminQuery<AdminCustomerSegments | null>(async () => {
    if (!hydrated) return null;
    return api.admin.customers.segments();
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;

  function renderTable(titleKey: string, rows: (typeof data.byTier)) {
    return (
      <Panel title={t(titleKey)} bodyClassName="flex flex-col gap-2">
        {rows.length === 0 ? (
          <EmptyState title={t("segments.empty")} lede="" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">{t("segments.columns.segment")}</th>
                  <th className="py-2 pr-3 text-end">{t("segments.columns.count")}</th>
                  <th className="py-2 pr-3 text-end">{t("segments.columns.revenue")}</th>
                  <th className="py-2 text-end">{t("segments.columns.avgLtv")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-b border-border/60">
                    <td className="py-2 pr-3 font-medium">{row.label}</td>
                    <td className="py-2 pr-3 text-end tabular">{formatNumber(row.count, locale)}</td>
                    <td className="py-2 pr-3 text-end tabular">
                      {formatPrice(row.revenueCents, { locale, currency: "USD" })}
                    </td>
                    <td className="py-2 text-end tabular">
                      {formatPrice(row.avgLtvCents, { locale, currency: "USD" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    );
  }

  return (
    <>
      <PageHeader title={t("segments.title")} lede={t("segments.lede")} />
      <div className="flex flex-col gap-4">
        {renderTable("segments.tierTitle", data.byTier)}
        {renderTable("segments.tagTitle", data.byTag)}
        {renderTable("segments.countryTitle", data.byCountry)}
      </div>
    </>
  );
}
