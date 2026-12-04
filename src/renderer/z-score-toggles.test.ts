import { describe, expect, it } from "vitest";
import {
  DEFAULT_Z_SCORE_TOGGLES,
  readZScoreToggles,
  writeZScoreToggles,
  zScoreTogglesStorageKey,
} from "./z-score-toggles";

describe("z-score toggles storage", () => {
  it("defaults to every toggle off", () => {
    const storage = memoryStorage();
    expect(readZScoreToggles(3, storage)).toEqual(DEFAULT_Z_SCORE_TOGGLES);
  });

  it("round-trips toggles for a class", () => {
    const storage = memoryStorage();
    const toggles = {
      assessments: true,
      categories: false,
      subcategories: true,
      course: false,
    };

    writeZScoreToggles(7, toggles, storage);
    expect(storage.getItem(zScoreTogglesStorageKey(7))).toContain("assessments");
    expect(readZScoreToggles(7, storage)).toEqual(toggles);
    expect(readZScoreToggles(8, storage)).toEqual(DEFAULT_Z_SCORE_TOGGLES);
  });

  it("falls back when the stored value is invalid", () => {
    const storage = memoryStorage();
    storage.setItem(zScoreTogglesStorageKey(1), "{not-json");
    expect(readZScoreToggles(1, storage)).toEqual(DEFAULT_Z_SCORE_TOGGLES);

    storage.setItem(zScoreTogglesStorageKey(1), JSON.stringify({ assessments: "yes" }));
    expect(readZScoreToggles(1, storage)).toEqual(DEFAULT_Z_SCORE_TOGGLES);
  });
});

function memoryStorage(): Storage {
  const values = new Map<string, string>();

  return {
    get length() {
      return values.size;
    },
    clear() {
      values.clear();
    },
    getItem(key: string) {
      return values.has(key) ? (values.get(key) ?? null) : null;
    },
    key() {
      return null;
    },
    removeItem(key: string) {
      values.delete(key);
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}
