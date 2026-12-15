import type { DestinationSeed } from "./destinations";

/**
 * Monthly climate for a destination, derived from its base high and rain so
 * the chart is plausible and consistent (brief §11: generated, never typed by
 * hand). Northern-hemisphere seasonality; the few southern destinations are
 * flipped by latitude.
 */
export function climateFor(seed: DestinationSeed) {
  const [baseHigh, baseRain] = seed.climateBase;
  const southern = seed.lat < 0;
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    // Seasonal swing peaks in July (north) or January (south).
    const phase = southern ? month + 6 : month;
    const swing = Math.cos(((phase - 7) / 12) * 2 * Math.PI); // +1 in July
    const tempC = Math.round(baseHigh - 6 * swing);
    // Rain is higher at the "winter" end of the local season.
    const rainMm = Math.round(baseRain * (0.55 + 0.45 * (1 - swing)));
    const crowd =
      tempC > baseHigh - 2 ? 5 : tempC > baseHigh - 5 ? 4 : tempC > baseHigh - 9 ? 3 : 2;
    return { month, tempC, rainMm, crowd };
  });
}
