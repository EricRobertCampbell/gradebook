import { describe, expect, it } from "vitest";
import { focusedWorkIdFromEventTarget } from "./grade-table-focus";

interface FakeMarkInput {
  dataset: {
    workId?: string;
  };
  closest: (selector: string) => FakeMarkInput | null;
}

function markInput(workId: string | undefined): FakeMarkInput {
  const input: FakeMarkInput = {
    dataset: workId === undefined ? {} : { workId },
    closest(selector: string) {
      return selector === "input.grade-score-input[data-work-id]" && workId !== undefined
        ? input
        : null;
    },
  };
  return input;
}

describe("focusedWorkIdFromEventTarget", () => {
  it("returns null for a non-element target", () => {
    expect(focusedWorkIdFromEventTarget(null)).toBeNull();
  });

  it("reads data-work-id from a raw mark input", () => {
    expect(focusedWorkIdFromEventTarget(markInput("42"))).toBe(42);
  });

  it("reads data-work-id through closest from a nested target", () => {
    const input = markInput("7");
    const nested: FakeMarkInput = {
      dataset: {},
      closest(selector: string) {
        return input.closest(selector);
      },
    };
    expect(focusedWorkIdFromEventTarget(nested)).toBe(7);
  });

  it("ignores inputs that are not raw mark fields", () => {
    expect(focusedWorkIdFromEventTarget(markInput(undefined))).toBeNull();
  });

  it("ignores non-integer work ids", () => {
    expect(focusedWorkIdFromEventTarget(markInput("1.5"))).toBeNull();
  });
});
