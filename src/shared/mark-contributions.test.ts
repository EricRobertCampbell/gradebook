import { describe, expect, it } from "vitest";
import { markContributionPoints } from "./mark-contributions";
import type { GradeCategory, GradeWork, Student, StudentGradeRow, StudentWorkGrade } from "./ipc";

describe("markContributionPoints", () => {
  it("gives a single countable mark the whole course contribution", () => {
    const categories = [flatCategory(10, "Unit", 1, [work(1, 10)])];
    const row = flatRow(10, 0.8, [counted(1, 0.8, 2)]);

    expect(markContributionPoints(categories, row)).toEqual([
      expect.objectContaining({
        workId: 1,
        contribution: 1,
        percent: 0.8,
        categoryName: "Unit",
      }),
    ]);
  });

  it("splits equal assessment weights evenly inside one category", () => {
    const categories = [flatCategory(10, "Unit", 1, [work(1, 10), work(2, 10)])];
    const row = flatRow(10, 0.75, [counted(1, 0.5, 1), counted(2, 1, 1)]);
    const points = markContributionPoints(categories, row);

    expect(points).toHaveLength(2);
    expect(points.map((point) => point.contribution).sort()).toEqual([0.5, 0.5]);
    expect(sum(points.map((point) => point.contribution))).toBeCloseTo(1);
  });

  it("renormalises when a sibling work is unmarked", () => {
    const categories = [flatCategory(10, "Unit", 1, [work(1, 10), work(2, 10)])];
    const row = flatRow(10, 0.9, [counted(1, 0.9, 1), unmarked(2)]);
    const points = markContributionPoints(categories, row);

    expect(points).toEqual([expect.objectContaining({ workId: 1, contribution: 1 })]);
  });

  it("includes nested subcategory and category-level works with sibling weights", () => {
    const quiz = work(1, 10);
    const essay = work(2, null, 20);
    const categories: Array<GradeCategory> = [
      {
        id: 10,
        classId: 1,
        name: "Unit",
        notes: "",
        weight: 1,
        sortOrder: 0,
        works: [quiz],
        subcategories: [
          {
            id: 20,
            categoryId: 10,
            name: "Essays",
            weight: 1,
            sortOrder: 0,
            works: [essay],
          },
        ],
      },
    ];
    const row: StudentGradeRow = {
      student: student(1, "Alex"),
      coursePercent: 0.7,
      courseGoalMark: null,
      categories: [
        {
          categoryId: 10,
          percent: 0.7,
          goalMark: null,
          excused: false,
          works: [counted(1, 0.8, 1)],
          subcategories: [
            {
              subcategoryId: 20,
              percent: 0.6,
              goalMark: null,
              excused: false,
              works: [counted(2, 0.6, 1)],
            },
          ],
        },
      ],
    };
    const points = markContributionPoints(categories, row);

    expect(sum(points.map((point) => point.contribution))).toBeCloseTo(1);
    expect(points.find((point) => point.workId === 1)?.contribution).toBeCloseTo(0.5);
    expect(points.find((point) => point.workId === 2)?.contribution).toBeCloseTo(0.5);
    expect(points.find((point) => point.workId === 2)?.subcategoryName).toBe("Essays");
  });

  it("does not let an excused subcategory consume category sibling weight", () => {
    const categories: Array<GradeCategory> = [
      {
        id: 10,
        classId: 1,
        name: "Unit",
        notes: "",
        weight: 1,
        sortOrder: 0,
        works: [work(1, 10)],
        subcategories: [
          {
            id: 20,
            categoryId: 10,
            name: "Essays",
            weight: 3,
            sortOrder: 0,
            works: [work(2, null, 20)],
          },
        ],
      },
    ];
    const row: StudentGradeRow = {
      student: student(1, "Alex"),
      coursePercent: 0.8,
      courseGoalMark: null,
      categories: [
        {
          categoryId: 10,
          percent: 0.8,
          goalMark: null,
          excused: false,
          works: [counted(1, 0.8, 1)],
          subcategories: [
            {
              subcategoryId: 20,
              percent: null,
              goalMark: null,
              excused: true,
              works: [{ ...counted(2, 0.5, 1), excused: true }],
            },
          ],
        },
      ],
    };
    const points = markContributionPoints(categories, row);

    expect(points).toEqual([expect.objectContaining({ workId: 1, contribution: 1 })]);
    expect(points.some((point) => point.workId === 2)).toBe(false);
  });

  it("plots not-handed-in at zero percent with its contribution share", () => {
    const categories = [flatCategory(10, "Unit", 1, [work(1, 10), work(2, 10)])];
    const row = flatRow(10, 0.5, [nhi(1, 1), counted(2, 1, 1)]);
    const points = markContributionPoints(categories, row);

    expect(points.find((point) => point.workId === 1)).toEqual(
      expect.objectContaining({ percent: 0, contribution: 0.5 }),
    );
  });

  it("splits course weight across categories by category weight", () => {
    const categories: Array<GradeCategory> = [
      flatCategory(10, "Light", 1, [work(1, 10)]),
      flatCategory(11, "Heavy", 3, [work(2, 11)]),
    ];
    const row: StudentGradeRow = {
      student: student(1, "Alex"),
      coursePercent: 0.85,
      courseGoalMark: null,
      categories: [
        {
          categoryId: 10,
          percent: 0.7,
          goalMark: null,
          excused: false,
          works: [counted(1, 0.7, 1)],
          subcategories: [],
        },
        {
          categoryId: 11,
          percent: 0.9,
          goalMark: null,
          excused: false,
          works: [counted(2, 0.9, 1)],
          subcategories: [],
        },
      ],
    };
    const points = markContributionPoints(categories, row);

    expect(points.find((point) => point.workId === 1)?.contribution).toBeCloseTo(0.25);
    expect(points.find((point) => point.workId === 2)?.contribution).toBeCloseTo(0.75);
    expect(sum(points.map((point) => point.contribution))).toBeCloseTo(1);
  });

  it("splits unequal assessment weights inside a subcategory", () => {
    const categories: Array<GradeCategory> = [
      {
        id: 10,
        classId: 1,
        name: "Unit",
        notes: "",
        weight: 1,
        sortOrder: 0,
        works: [],
        subcategories: [
          {
            id: 20,
            categoryId: 10,
            name: "Essays",
            weight: 1,
            sortOrder: 0,
            works: [work(1, null, 20), work(2, null, 20)],
          },
        ],
      },
    ];
    const row: StudentGradeRow = {
      student: student(1, "Alex"),
      coursePercent: 0.7,
      courseGoalMark: null,
      categories: [
        {
          categoryId: 10,
          percent: 0.7,
          goalMark: null,
          excused: false,
          works: [],
          subcategories: [
            {
              subcategoryId: 20,
              percent: 0.7,
              goalMark: null,
              excused: false,
              works: [counted(1, 0.5, 1), counted(2, 1, 3)],
            },
          ],
        },
      ],
    };
    const points = markContributionPoints(categories, row);

    expect(points.find((point) => point.workId === 1)?.contribution).toBeCloseTo(0.25);
    expect(points.find((point) => point.workId === 2)?.contribution).toBeCloseTo(0.75);
    expect(sum(points.map((point) => point.contribution))).toBeCloseTo(1);
  });

  it("skips exempt and unmarked assessments", () => {
    const categories = [flatCategory(10, "Unit", 1, [work(1, 10), work(2, 10), work(3, 10)])];
    const row = flatRow(10, 0.8, [counted(1, 0.8, 1), exempt(2, 0.9, 1), unmarked(3)]);
    const points = markContributionPoints(categories, row);

    expect(points.map((point) => point.workId)).toEqual([1]);
  });
});

function flatCategory(
  id: number,
  name: string,
  weight: number,
  works: Array<GradeWork>,
): GradeCategory {
  return {
    id,
    classId: 1,
    name,
    notes: "",
    weight,
    sortOrder: 0,
    works,
    subcategories: [],
  };
}

function flatRow(
  categoryId: number,
  categoryPercent: number,
  works: Array<StudentWorkGrade>,
): StudentGradeRow {
  return {
    student: student(1, "Alex"),
    coursePercent: categoryPercent,
    courseGoalMark: null,
    categories: [
      {
        categoryId,
        percent: categoryPercent,
        goalMark: null,
        excused: false,
        works,
        subcategories: [],
      },
    ],
  };
}

function work(
  id: number,
  categoryId: number | null,
  subcategoryId: number | null = null,
): GradeWork {
  return {
    id,
    categoryId,
    subcategoryId,
    name: `Work ${id}`,
    notes: "",
    date: null,
    maximumScore: 10,
    weight: 1,
    sortOrder: id,
  };
}

function counted(workId: number, percent: number, weight: number): StudentWorkGrade {
  return {
    workId,
    assessment: {
      id: workId,
      workId,
      studentId: 1,
      score: percent * 10,
      date: "2026-01-01",
      weight,
      notes: "",
      status: "counted",
    },
    adjustments: [],
    percent,
    goalMark: null,
    excused: false,
  };
}

function nhi(workId: number, weight: number): StudentWorkGrade {
  return {
    workId,
    assessment: {
      id: workId,
      workId,
      studentId: 1,
      score: null,
      date: "2026-01-01",
      weight,
      notes: "",
      status: "nhi",
    },
    adjustments: [],
    percent: 0,
    goalMark: null,
    excused: false,
  };
}

function exempt(workId: number, percent: number, weight: number): StudentWorkGrade {
  return {
    workId,
    assessment: {
      id: workId,
      workId,
      studentId: 1,
      score: percent * 10,
      date: "2026-01-01",
      weight,
      notes: "",
      status: "exempt",
    },
    adjustments: [],
    percent,
    goalMark: null,
    excused: false,
  };
}

function unmarked(workId: number): StudentWorkGrade {
  return {
    workId,
    assessment: null,
    adjustments: [],
    percent: null,
    goalMark: null,
    excused: false,
  };
}

function student(id: number, firstName: string): Student {
  return {
    id,
    firstName,
    lastName: "Student",
    preferredName: firstName,
    email: "",
    notes: "",
  };
}

function sum(values: Array<number>): number {
  return values.reduce((total, value) => total + value, 0);
}
