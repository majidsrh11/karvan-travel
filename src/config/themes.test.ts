import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRESET,
  THEME_PRESETS,
  isPresetSlug,
  presetAttribute,
} from "./themes";

describe("theme presets", () => {
  it("defines six presets (brief §5.1)", () => {
    expect(THEME_PRESETS).toHaveLength(6);
  });

  it("uses the default preset when no attribute should be set", () => {
    expect(presetAttribute(DEFAULT_PRESET)).toBeUndefined();
  });

  it("returns the slug as the data-theme attribute for non-default presets", () => {
    expect(presetAttribute("sahara")).toBe("sahara");
    expect(presetAttribute("noir")).toBe("noir");
  });

  it("recognises known slugs only", () => {
    expect(isPresetSlug("fjord")).toBe(true);
    expect(isPresetSlug("unknown")).toBe(false);
  });
});
