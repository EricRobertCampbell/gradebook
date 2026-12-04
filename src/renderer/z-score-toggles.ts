export type ZScoreScope = "assessments" | "categories" | "subcategories" | "course";

export interface ZScoreToggleState {
  assessments: boolean;
  categories: boolean;
  subcategories: boolean;
  course: boolean;
}

export const DEFAULT_Z_SCORE_TOGGLES: ZScoreToggleState = {
  assessments: false,
  categories: false,
  subcategories: false,
  course: false,
};

export function zScoreTogglesStorageKey(classId: number): string {
  return `gradebook:z-score-toggles:${classId}`;
}

export function readZScoreToggles(
  classId: number,
  storage: Pick<Storage, "getItem">,
): ZScoreToggleState {
  const raw = storage.getItem(zScoreTogglesStorageKey(classId));

  if (raw === null) {
    return { ...DEFAULT_Z_SCORE_TOGGLES };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return normaliseZScoreToggles(parsed);
  } catch {
    return { ...DEFAULT_Z_SCORE_TOGGLES };
  }
}

export function writeZScoreToggles(
  classId: number,
  toggles: ZScoreToggleState,
  storage: Pick<Storage, "setItem">,
): void {
  storage.setItem(zScoreTogglesStorageKey(classId), JSON.stringify(toggles));
}

function normaliseZScoreToggles(value: unknown): ZScoreToggleState {
  if (typeof value !== "object" || value === null) {
    return { ...DEFAULT_Z_SCORE_TOGGLES };
  }

  return {
    assessments: readFlag(value, "assessments"),
    categories: readFlag(value, "categories"),
    subcategories: readFlag(value, "subcategories"),
    course: readFlag(value, "course"),
  };
}

function readFlag(value: object, key: ZScoreScope): boolean {
  return Reflect.get(value, key) === true;
}
