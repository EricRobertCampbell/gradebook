import { sampleStandardDeviation } from "simple-statistics";
import { mean, workCountsTowardAverage } from "./grades";
import type { ClassGradebook, StudentWorkGrade } from "./ipc";

export interface ColumnStats {
  mean: number | null;
  sampleSd: number | null;
  hasSampleStats: boolean;
}

export interface ScopeToggleAvailability {
  assessments: boolean;
  categories: boolean;
  subcategories: boolean;
  course: boolean;
}

export interface WorkColumnZScores {
  mean: number | null;
  hasSampleStats: boolean;
  zScores: Array<number | null>;
}

export interface SubcategoryColumnZScores {
  mean: number | null;
  hasSampleStats: boolean;
  zScores: Array<number | null>;
  works: Array<WorkColumnZScores>;
}

export interface CategoryColumnZScores {
  mean: number | null;
  hasSampleStats: boolean;
  zScores: Array<number | null>;
  works: Array<WorkColumnZScores>;
  subcategories: Array<SubcategoryColumnZScores>;
}

export interface ClassZScoreModel {
  course: {
    mean: number | null;
    hasSampleStats: boolean;
    zScores: Array<number | null>;
  };
  categories: Array<CategoryColumnZScores>;
  availability: ScopeToggleAvailability;
}

const SAMPLE_SD_ZERO_EPSILON = 1e-12;

export function sampleSd(values: Array<number>): number | null {
  if (values.length < 2) {
    return null;
  }

  const sd = sampleStandardDeviation(values);

  if (!Number.isFinite(sd)) {
    return null;
  }

  // Identical ratios can yield a tiny non-zero sample SD from floating-point noise.
  if (Math.abs(sd) <= SAMPLE_SD_ZERO_EPSILON) {
    return 0;
  }

  return sd;
}

export function zScore(value: number, meanValue: number, sd: number): number | null {
  if (!Number.isFinite(value) || !Number.isFinite(meanValue) || !Number.isFinite(sd) || sd === 0) {
    return null;
  }

  return (value - meanValue) / sd;
}

export function formatZScore(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }

  const rounded = Math.round(value * 10) / 10;

  if (rounded === 0) {
    return "0.0";
  }

  const absolute = Math.abs(rounded).toFixed(1);
  return rounded > 0 ? `+${absolute}` : `−${absolute}`;
}

export function columnStatsFromPercents(percents: Array<number | null>): ColumnStats {
  const values = percents.flatMap((percent) => {
    if (percent === null || !Number.isFinite(percent)) {
      return [];
    }

    return [percent];
  });
  const columnMean = mean(values);
  const columnSd = sampleSd(values);

  return {
    mean: columnMean,
    sampleSd: columnSd,
    hasSampleStats: values.length >= 2,
  };
}

export function zScoresForPercents(percents: Array<number | null>): {
  mean: number | null;
  hasSampleStats: boolean;
  zScores: Array<number | null>;
} {
  const stats = columnStatsFromPercents(percents);
  const zScores = percents.map((percent) => {
    if (
      percent === null ||
      !Number.isFinite(percent) ||
      !stats.hasSampleStats ||
      stats.mean === null ||
      stats.sampleSd === null
    ) {
      return null;
    }

    return zScore(percent, stats.mean, stats.sampleSd);
  });

  return {
    mean: stats.mean,
    hasSampleStats: stats.hasSampleStats,
    zScores,
  };
}

export function workComparablePercent(workGrade: StudentWorkGrade | undefined): number | null {
  if (!workGrade || !workCountsTowardAverage(workGrade)) {
    return null;
  }

  return workGrade.percent;
}

export function buildClassZScoreModel(gradebook: ClassGradebook): ClassZScoreModel {
  const rows = gradebook.students;
  const course = zScoresForPercents(rows.map((row) => row.coursePercent));
  const categories = gradebook.categories.map((category, categoryIndex) => {
    const categoryPercents = rows.map((row) => row.categories[categoryIndex]?.percent ?? null);
    const categoryColumn = zScoresForPercents(categoryPercents);
    const categoryWorks = category.works.map((_work, workIndex) =>
      zScoresForPercents(
        rows.map((row) => workComparablePercent(row.categories[categoryIndex]?.works[workIndex])),
      ),
    );
    const subcategories = category.subcategories.map((_subcategory, subcategoryIndex) => {
      const subcategoryPercents = rows.map(
        (row) => row.categories[categoryIndex]?.subcategories[subcategoryIndex]?.percent ?? null,
      );
      const subcategoryColumn = zScoresForPercents(subcategoryPercents);
      const subcategoryWorks = (category.subcategories[subcategoryIndex]?.works ?? []).map(
        (_work, workIndex) =>
          zScoresForPercents(
            rows.map((row) =>
              workComparablePercent(
                row.categories[categoryIndex]?.subcategories[subcategoryIndex]?.works[workIndex],
              ),
            ),
          ),
      );

      return {
        mean: subcategoryColumn.mean,
        hasSampleStats: subcategoryColumn.hasSampleStats,
        zScores: subcategoryColumn.zScores,
        works: subcategoryWorks,
      } satisfies SubcategoryColumnZScores;
    });

    return {
      mean: categoryColumn.mean,
      hasSampleStats: categoryColumn.hasSampleStats,
      zScores: categoryColumn.zScores,
      works: categoryWorks,
      subcategories,
    } satisfies CategoryColumnZScores;
  });

  return {
    course,
    categories,
    availability: {
      assessments: anyWorkHasSampleStats(categories),
      categories: categories.some((category) => category.hasSampleStats),
      subcategories: categories.some((category) =>
        category.subcategories.some((subcategory) => subcategory.hasSampleStats),
      ),
      course: course.hasSampleStats,
    },
  };
}

function anyWorkHasSampleStats(categories: Array<CategoryColumnZScores>): boolean {
  return categories.some(
    (category) =>
      category.works.some((work) => work.hasSampleStats) ||
      category.subcategories.some((subcategory) =>
        subcategory.works.some((work) => work.hasSampleStats),
      ),
  );
}
