import { describe, expect, it, beforeEach, afterEach } from "vitest";
import {
  MAX_LATENCY_MS,
  MIN_LATENCY_MS,
  MockNetworkError,
  getErrorRate,
  randomLatency,
  setErrorRate,
  throughMockNetwork,
  wrapAdapterWithNetwork,
} from "./mock-network";

describe("randomLatency", () => {
  it("stays inside the 150–600ms window the brief asks for", () => {
    expect(randomLatency(() => 0)).toBe(MIN_LATENCY_MS);
    expect(randomLatency(() => 1)).toBe(MAX_LATENCY_MS);
    expect(randomLatency(() => 0.5)).toBeGreaterThanOrEqual(MIN_LATENCY_MS);
    expect(randomLatency(() => 0.5)).toBeLessThanOrEqual(MAX_LATENCY_MS);
  });
});

describe("throughMockNetwork", () => {
  afterEach(() => setErrorRate(null));

  it("returns the wrapped value", async () => {
    const result = await throughMockNetwork("tours.list", () => 42, { instant: true });
    expect(result).toBe(42);
  });

  it("actually waits when not instant", async () => {
    const started = Date.now();
    await throughMockNetwork("tours.list", () => "ok", { instant: false, random: () => 0 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(MIN_LATENCY_MS - 5);
  });

  it("throws a MockNetworkError when the error rate is 1", async () => {
    setErrorRate(1);
    await expect(
      throughMockNetwork("tours.list", () => "ok", { instant: false }),
    ).rejects.toBeInstanceOf(MockNetworkError);
  });

  it("never throws when the error rate is 0", async () => {
    setErrorRate(0);
    await expect(
      throughMockNetwork("tours.list", () => "ok", { instant: false }),
    ).resolves.toBe("ok");
  });

  it("skips both the delay and the error when instant", async () => {
    setErrorRate(1);
    await expect(
      throughMockNetwork("tours.list", () => "ok", { instant: true }),
    ).resolves.toBe("ok");
  });
});

describe("error rate setting", () => {
  beforeEach(() => setErrorRate(null));

  it("clamps to the 0–1 range", () => {
    setErrorRate(5);
    expect(getErrorRate()).toBe(1);
    setErrorRate(-3);
    expect(getErrorRate()).toBe(0);
  });

  it("is off by default", () => {
    setErrorRate(null);
    expect(getErrorRate()).toBe(0);
  });
});

describe("wrapAdapterWithNetwork", () => {
  it("wraps nested namespaces more than one level deep", async () => {
    const previous = process.env.KARVAN_MOCK_INSTANT;
    delete process.env.KARVAN_MOCK_INSTANT;
    setErrorRate(1);
    try {
      const wrapped = wrapAdapterWithNetwork({
        admin: { payments: { list: async () => ["ok"] } },
        flat: { list: async () => ["ok"] },
      });
      await expect(wrapped.admin.payments.list()).rejects.toBeInstanceOf(MockNetworkError);
      await expect(wrapped.flat.list()).rejects.toBeInstanceOf(MockNetworkError);
    } finally {
      setErrorRate(null);
      if (previous !== undefined) process.env.KARVAN_MOCK_INSTANT = previous;
    }
  });
});
