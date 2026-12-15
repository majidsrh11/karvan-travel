import { describe, expect, it } from "vitest";
import { checkCandidate } from "./quality";

const slotQuery = "Silk Road desert caravan dunes golden hour";

function candidate(overrides: Partial<Parameters<typeof checkCandidate>[0]> = {}) {
  return {
    title: "Camel caravan crossing sand dunes at golden hour",
    author: "A Photographer",
    width: 2400,
    height: 1600,
    tags: [],
    ...overrides,
  };
}

describe("checkCandidate", () => {
  it("accepts an on-topic landscape photo", () => {
    expect(checkCandidate(candidate(), slotQuery, 1600, "landscape").ok).toBe(true);
  });

  it("rejects a scene that only word-matches the query", () => {
    const verdict = checkCandidate(
      candidate({
        title: "DSC 7675 Quiet illuminated main street at night, a lone car moves through a warm neighbourhood",
      }),
      slotQuery,
      1600,
      "landscape",
    );
    expect(verdict.ok).toBe(false);
    // Rejected either as a camera-style file name or as off-topic; both are safe.
    expect(verdict.reason).toMatch(/file name|off-topic/);
  });

  it("rejects a long but off-topic description", () => {
    const verdict = checkCandidate(
      candidate({
        title: "Quiet illuminated main street at night, a lone car moves through a warm neighbourhood",
      }),
      slotQuery,
      1600,
      "landscape",
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.reason).toContain("off-topic");
  });

  it("rejects a camera file name as a title", () => {
    const verdict = checkCandidate(candidate({ title: "426A0864" }), slotQuery, 1600, "landscape");
    expect(verdict.ok).toBe(false);
  });

  it("rejects images below the slot's minimum width", () => {
    const verdict = checkCandidate(candidate({ width: 800 }), slotQuery, 1600, "landscape");
    expect(verdict.ok).toBe(false);
    expect(verdict.reason).toContain("too small");
  });

  it("rejects a portrait image for a landscape slot", () => {
    const verdict = checkCandidate(candidate({ width: 1200, height: 2000 }), slotQuery, 1000, "landscape");
    expect(verdict.ok).toBe(false);
    expect(verdict.reason).toContain("not landscape");
  });

  it("rejects an unknown author", () => {
    const verdict = checkCandidate(candidate({ author: "Unknown" }), slotQuery, 1600, "landscape");
    expect(verdict.ok).toBe(false);
    expect(verdict.reason).toContain("no identifiable author");
  });
});
