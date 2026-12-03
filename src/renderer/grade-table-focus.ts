interface WorkMarkFocusTarget {
  closest: (selector: string) => WorkMarkFocusTarget | null;
  dataset?: {
    workId?: string;
  };
}

export function focusedWorkIdFromEventTarget(
  target: EventTarget | WorkMarkFocusTarget | null,
): number | null {
  if (target === null || typeof target !== "object" || !isWorkMarkFocusTarget(target)) {
    return null;
  }

  const input = target.closest("input.grade-score-input[data-work-id]");
  const raw = input?.dataset?.workId;
  if (raw === undefined || raw === "") {
    return null;
  }

  const id = Number(raw);
  return Number.isInteger(id) ? id : null;
}

function isWorkMarkFocusTarget(value: object): value is WorkMarkFocusTarget {
  return "closest" in value && typeof Reflect.get(value, "closest") === "function";
}
