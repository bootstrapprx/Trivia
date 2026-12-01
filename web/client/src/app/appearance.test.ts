import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_APPEARANCE,
  appearanceStorageKey,
  migrateLegacyAppearance,
  normalizeAppearance,
  readAppearance,
} from "@/app/appearance";
import { STORAGE_KEYS } from "@/app/storage";

afterEach(() => vi.unstubAllGlobals());

describe("student appearance preferences", () => {
  it("keeps the original Trivia layout as the untouched default", () => {
    expect(DEFAULT_APPEARANCE).toEqual({
      effect: "original",
      pattern: "none",
      palette: "trivia",
      theme: "light",
      intensity: 48,
      motion: true,
    });
  });

  it("scopes saved preferences to the student instead of sharing between accounts", () => {
    expect(appearanceStorageKey(42)).toBe("trivia-appearance-v1:user-42");
    expect(appearanceStorageKey(43)).not.toBe(appearanceStorageKey(42));
    expect(appearanceStorageKey(null)).toBe("trivia-appearance-v1:guest");
  });

  it("migrates the previous theme once without carrying it to another account", () => {
    const values = new Map<string, string>([[STORAGE_KEYS.theme, "dark"]]);
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    expect(migrateLegacyAppearance(42)?.theme).toBe("dark");
    expect(readAppearance(42).theme).toBe("dark");
    expect(migrateLegacyAppearance(43)).toBeNull();
    expect(readAppearance(43)).toEqual(DEFAULT_APPEARANCE);
  });

  it("rejects unknown choices and clamps intensity when reading stored data", () => {
    expect(
      normalizeAppearance({
        effect: "unrecognized",
        pattern: "squares",
        palette: "neon",
        theme: "sepia",
        intensity: 150,
        motion: false,
      })
    ).toEqual({
      ...DEFAULT_APPEARANCE,
      intensity: 100,
      motion: false,
    });
  });

  it("clamps negative intensity and preserves valid appearance choices", () => {
    expect(
      normalizeAppearance({
        effect: "aurora",
        pattern: "contours",
        palette: "orchid",
        theme: "dark",
        intensity: -12,
        motion: true,
      })
    ).toEqual({
      effect: "aurora",
      pattern: "contours",
      palette: "orchid",
      theme: "dark",
      intensity: 0,
      motion: true,
    });
  });
});
