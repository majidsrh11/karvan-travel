import { describe, expect, it } from "vitest";
import { getDatabase } from "./db";
import { ADMIN_RANGE_DAYS, buildAdminDashboard, searchAdmin } from "./build-admin";

const db = getDatabase();

describe("ops console analytics", () => {
  it("computes the KPI row from the seeded rows, not from typed numbers", () => {
    const dashboard = buildAdminDashboard(db, "30d");
    const grossKpi = dashboard.kpis.find((kpi) => kpi.key === "gross")!;
    const bookingsKpi = dashboard.kpis.find((kpi) => kpi.key === "bookings")!;

    const inPeriod = db.bookings.filter(
      (booking) =>
        booking.status !== "cancelled" &&
        booking.createdAt.slice(0, 10) >= dashboard.periodStart &&
        booking.createdAt.slice(0, 10) <= dashboard.periodEnd,
    );

    expect(bookingsKpi.value).toBe(inPeriod.length);
    expect(grossKpi.value).toBe(
      inPeriod.reduce((sum, booking) => sum + booking.totalCents, 0),
    );
    expect(dashboard.series).toHaveLength(ADMIN_RANGE_DAYS["30d"]);
  });

  it("keeps the conversion funnel non-increasing", () => {
    const funnel = buildAdminDashboard(db, "90d").funnel;
    for (let index = 1; index < funnel.length; index += 1) {
      expect(funnel[index]!.value).toBeLessThanOrEqual(funnel[index - 1]!.value);
    }
    expect(funnel[0]!.stepPercent).toBeNull();
  });

  it("counts every seeded booking in the pipeline exactly once", () => {
    const pipeline = buildAdminDashboard(db, "30d").pipeline;
    expect(pipeline.reduce((sum, slice) => sum + slice.count, 0)).toBe(db.bookings.length);
  });

  it("keeps heatmap percentages inside 0–100", () => {
    for (const row of buildAdminDashboard(db, "30d").heatmap) {
      expect(row.weeks).toHaveLength(12);
      for (const week of row.weeks) {
        expect(week.percent).toBeGreaterThanOrEqual(0);
        expect(week.percent).toBeLessThanOrEqual(100);
      }
    }
  });

  it("mirrors the pending refund queue in the action center", () => {
    const actions = buildAdminDashboard(db, "30d").actions;
    const refunds = actions.find((item) => item.key === "refunds")!;
    expect(refunds.count).toBe(db.refunds.filter((refund) => refund.status === "requested").length);
  });

  it("searches bookings by reference and nothing for a one-letter query", () => {
    const results = searchAdmin(db, "KRN-8H4T2Q", "booking");
    expect(results[0]?.label).toBe("KRN-8H4T2Q");
    expect(results[0]?.type).toBe("booking");
    expect(searchAdmin(db, "k", "all")).toEqual([]);
  });
});
