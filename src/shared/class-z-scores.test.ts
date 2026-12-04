import { sampleStandardDeviation } from "simple-statistics";
import { describe, expect, it } from "vitest";
import {
  buildClassZScoreModel,
  columnStatsFromPercents,
  formatZScore,
  sampleSd,
  workComparablePercent,
  zScore,
  zScoresForPercents,
} from "./class-z-scores";
import { mean } from "./grades";
import type { ClassGradebook, StudentWorkGrade } from "./ipc";

describe("sampleSd", () => {
  it("returns null when fewer than two values exist", () => {
    expect(sampleSd([])).toBeNull();
    expect(sampleSd([1])).toBeNull();
  });

  it("returns the sample standard deviation", () => {
    expect(sampleSd([1, 2, 3])).toBeCloseTo(1);
  });

  it("treats floating-point noise from identical ratios as zero", () => {
    const identicalRatios = [0.4, 0.4, 0.4];
    const rawSd = sampleStandardDeviation(identicalRatios);

    expect(rawSd).toBeGreaterThan(0);
    expect(rawSd).toBeLessThan(1e-12);
    expect(sampleSd(identicalRatios)).toBe(0);
    expect(zScoresForPercents(identicalRatios).zScores).toEqual([null, null, null]);
  });
});

describe("zScore", () => {
  it("returns (value - mean) / sd", () => {
    expect(zScore(3, 2, 1)).toBe(1);
  });

  it("returns null when the sample standard deviation is zero", () => {
    expect(zScore(1, 1, 0)).toBeNull();
  });
});

describe("formatZScore", () => {
  it("formats a signed value to one decimal place", () => {
    expect(formatZScore(1.23)).toBe("+1.2");
    expect(formatZScore(-0.56)).toBe("−0.6");
    expect(formatZScore(0)).toBe("0.0");
  });

  it("uses an em dash when the z-score is missing", () => {
    expect(formatZScore(null)).toBe("—");
  });
});

describe("columnStatsFromPercents", () => {
  it("marks columns with fewer than two values as lacking sample stats", () => {
    expect(columnStatsFromPercents([0.5, null])).toEqual({
      mean: 0.5,
      sampleSd: null,
      hasSampleStats: false,
    });
  });

  it("keeps hasSampleStats when the sample standard deviation is zero", () => {
    expect(columnStatsFromPercents([0.8, 0.8])).toEqual({
      mean: 0.8,
      sampleSd: 0,
      hasSampleStats: true,
    });
  });
});

describe("zScoresForPercents", () => {
  it("aligns the mean with mean() of the countable percents", () => {
    const percents = [0.5, null, 1, 0.75];
    const column = zScoresForPercents(percents);
    const stats = columnStatsFromPercents(percents);
    expect(column.mean).toBe(mean([0.5, 1, 0.75]));
    expect(column.hasSampleStats).toBe(true);
    expect(column.zScores[0]).toBeCloseTo(zScore(0.5, stats.mean!, stats.sampleSd!)!);
    expect(column.zScores[1]).toBeNull();
  });

  it("returns null z-scores when every value is identical", () => {
    expect(zScoresForPercents([0.4, 0.4, 0.4]).zScores).toEqual([null, null, null]);
  });
});

describe("workComparablePercent", () => {
  it("includes counted and not-handed-in percents", () => {
    expect(workComparablePercent(workGrade("counted", 0.9))).toBe(0.9);
    expect(workComparablePercent(workGrade("nhi", 0))).toBe(0);
  });

  it("excludes exempt and missing work", () => {
    expect(workComparablePercent(workGrade("exempt", 0.9))).toBeNull();
    expect(workComparablePercent(undefined)).toBeNull();
  });
});

describe("buildClassZScoreModel", () => {
  it("builds course, category, sub-category, and work z-scores with matching means", () => {
    const gradebook = twoStudentGradebook();
    const model = buildClassZScoreModel(gradebook);

    expect(model.course.mean).toBeCloseTo(0.75);
    expect(model.course.hasSampleStats).toBe(true);
    expect(model.course.zScores[0]).not.toBeNull();
    expect(model.categories[0]?.mean).toBeCloseTo(0.75);
    expect(model.categories[0]?.works[0]?.mean).toBeCloseTo(0.75);
    expect(model.categories[0]?.works[0]?.zScores[0]).toBeCloseTo(
      zScore(0.5, 0.75, sampleSd([0.5, 1])!)!,
    );
    expect(model.availability).toEqual({
      assessments: true,
      categories: true,
      subcategories: false,
      course: true,
    });
  });

  it("offers the assessment toggle when only one work has enough marks", () => {
    const gradebook = sparseAssessmentGradebook();
    const model = buildClassZScoreModel(gradebook);

    expect(model.availability.assessments).toBe(true);
    expect(model.categories[0]?.works[0]?.hasSampleStats).toBe(true);
    expect(model.categories[0]?.works[1]?.hasSampleStats).toBe(false);
    expect(model.categories[0]?.works[1]?.zScores).toEqual([null, null]);
  });

  it("hides scope toggles when fewer than two comparable percents exist", () => {
    const gradebook = singleStudentGradebook();
    const model = buildClassZScoreModel(gradebook);

    expect(model.availability).toEqual({
      assessments: false,
      categories: false,
      subcategories: false,
      course: false,
    });
  });
});

function workGrade(status: "counted" | "exempt" | "nhi", percent: number): StudentWorkGrade {
  return {
    workId: 1,
    assessment: {
      id: 1,
      workId: 1,
      studentId: 1,
      score: status === "nhi" ? null : percent * 10,
      weight: 1,
      status,
      date: "2026-01-01",
      notes: "",
    },
    adjustments: [],
    percent,
    goalMark: null,
    excused: false,
  };
}

function twoStudentGradebook(): ClassGradebook {
  return {
    categories: [
      {
        id: 1,
        classId: 1,
        name: "Unit",
        weight: 100,
        sortOrder: 0,
        notes: "",
        works: [
          {
            id: 10,
            categoryId: 1,
            subcategoryId: null,
            name: "Quiz",
            weight: 1,
            maximumScore: 10,
            sortOrder: 0,
            date: null,
            notes: "",
          },
        ],
        subcategories: [],
      },
    ],
    students: [studentRow(1, 0.5, 0.5), studentRow(2, 1, 1)],
  };
}

function sparseAssessmentGradebook(): ClassGradebook {
  const base = twoStudentGradebook();
  const category = base.categories[0]!;
  category.works.push({
    id: 11,
    categoryId: 1,
    subcategoryId: null,
    name: "Essay",
    weight: 1,
    maximumScore: 10,
    sortOrder: 1,
    date: null,
    notes: "",
  });

  for (const row of base.students) {
    const studentCategory = row.categories[0]!;
    studentCategory.works.push({
      workId: 11,
      assessment: null,
      adjustments: [],
      percent: null,
      goalMark: null,
      excused: false,
    });
  }

  base.students[0]!.categories[0]!.works[1] = workGrade("counted", 0.8);
  base.students[0]!.categories[0]!.works[1]!.workId = 11;

  return base;
}

function singleStudentGradebook(): ClassGradebook {
  return {
    categories: twoStudentGradebook().categories,
    students: [studentRow(1, 0.9, 0.9)],
  };
}

function studentRow(studentId: number, workPercent: number, coursePercent: number) {
  const work = workGrade("counted", workPercent);
  work.workId = 10;
  if (work.assessment) {
    work.assessment.workId = 10;
    work.assessment.studentId = studentId;
  }

  return {
    student: {
      id: studentId,
      firstName: `S${studentId}`,
      lastName: "Test",
      preferredName: "",
      email: "",
      notes: "",
    },
    coursePercent,
    courseGoalMark: null,
    categories: [
      {
        categoryId: 1,
        percent: coursePercent,
        goalMark: null,
        excused: false,
        subcategories: [],
        works: [work],
      },
    ],
  };
}
