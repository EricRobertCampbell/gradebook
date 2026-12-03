import { workCountsTowardAverage } from "./grades";
import type {
  GradeCategory,
  GradeSubcategory,
  GradeWork,
  StudentCategoryGrade,
  StudentGradeRow,
  StudentWorkGrade,
} from "./ipc";

export interface MarkContributionPoint {
  workId: number;
  workName: string;
  categoryId: number;
  categoryName: string;
  subcategoryId: number | null;
  subcategoryName: string | null;
  percent: number;
  contribution: number;
}

export function markContributionPoints(
  categories: Array<GradeCategory>,
  studentRow: StudentGradeRow,
): Array<MarkContributionPoint> {
  const courseWeightSum = positiveWeightSum(
    categories.flatMap((category) => {
      const grade = studentCategoryGrade(studentRow, category.id);
      if (!grade || grade.percent === null || !Number.isFinite(grade.percent)) {
        return [];
      }

      return [{ weight: category.weight }];
    }),
  );

  if (courseWeightSum === 0) {
    return [];
  }

  return categories.flatMap((category) => {
    const grade = studentCategoryGrade(studentRow, category.id);
    if (!grade || grade.percent === null || !Number.isFinite(grade.percent)) {
      return [];
    }

    if (!Number.isFinite(category.weight) || category.weight <= 0) {
      return [];
    }

    const categoryShare = category.weight / courseWeightSum;
    const siblingWeightSum = categorySiblingWeightSum(category, grade);

    if (siblingWeightSum === 0) {
      return [];
    }

    const categoryWorkPoints = category.works.flatMap((work) => {
      const workGrade = grade.works.find((item) => item.workId === work.id);
      return leafPoint(work, workGrade, category, null, categoryShare / siblingWeightSum);
    });

    const subcategoryPoints = category.subcategories.flatMap((subcategory) => {
      const subcategoryGrade = grade.subcategories.find(
        (item) => item.subcategoryId === subcategory.id,
      );
      if (
        !subcategoryGrade ||
        subcategoryGrade.percent === null ||
        !Number.isFinite(subcategoryGrade.percent)
      ) {
        return [];
      }

      if (!Number.isFinite(subcategory.weight) || subcategory.weight <= 0) {
        return [];
      }

      const subcategoryShare = (subcategory.weight / siblingWeightSum) * categoryShare;
      const workWeightSum = countableWorkWeightSum(subcategoryGrade.works);

      if (workWeightSum === 0) {
        return [];
      }

      return subcategory.works.flatMap((work) => {
        const workGrade = subcategoryGrade.works.find((item) => item.workId === work.id);
        return leafPoint(work, workGrade, category, subcategory, subcategoryShare / workWeightSum);
      });
    });

    return [...categoryWorkPoints, ...subcategoryPoints];
  });
}

function leafPoint(
  work: GradeWork,
  workGrade: StudentWorkGrade | undefined,
  category: GradeCategory,
  subcategory: GradeSubcategory | null,
  weightFactor: number,
): Array<MarkContributionPoint> {
  if (!workGrade || !isCountableLeaf(workGrade)) {
    return [];
  }

  const assessmentWeight = workGrade.assessment?.weight;
  if (
    assessmentWeight === undefined ||
    !Number.isFinite(assessmentWeight) ||
    assessmentWeight <= 0 ||
    workGrade.percent === null ||
    !Number.isFinite(workGrade.percent)
  ) {
    return [];
  }

  return [
    {
      workId: work.id,
      workName: work.name,
      categoryId: category.id,
      categoryName: category.name,
      subcategoryId: subcategory?.id ?? null,
      subcategoryName: subcategory?.name ?? null,
      percent: workGrade.percent,
      contribution: assessmentWeight * weightFactor,
    },
  ];
}

function categorySiblingWeightSum(category: GradeCategory, grade: StudentCategoryGrade): number {
  const subcategoryWeights = category.subcategories.flatMap((subcategory) => {
    const subcategoryGrade = grade.subcategories.find(
      (item) => item.subcategoryId === subcategory.id,
    );
    if (
      !subcategoryGrade ||
      subcategoryGrade.percent === null ||
      !Number.isFinite(subcategoryGrade.percent) ||
      !Number.isFinite(subcategory.weight) ||
      subcategory.weight <= 0
    ) {
      return [];
    }

    return [{ weight: subcategory.weight }];
  });

  const workWeights = grade.works.flatMap((workGrade) => countableWeightItem(workGrade));

  return positiveWeightSum([...subcategoryWeights, ...workWeights]);
}

function countableWorkWeightSum(works: Array<StudentWorkGrade>): number {
  return positiveWeightSum(works.flatMap((workGrade) => countableWeightItem(workGrade)));
}

function countableWeightItem(workGrade: StudentWorkGrade): Array<{ weight: number }> {
  if (!isCountableLeaf(workGrade)) {
    return [];
  }

  const weight = workGrade.assessment?.weight;
  if (weight === undefined || !Number.isFinite(weight) || weight <= 0) {
    return [];
  }

  return [{ weight }];
}

function isCountableLeaf(workGrade: StudentWorkGrade): boolean {
  return (
    workCountsTowardAverage(workGrade) &&
    workGrade.percent !== null &&
    Number.isFinite(workGrade.percent)
  );
}

function studentCategoryGrade(
  studentRow: StudentGradeRow,
  categoryId: number,
): StudentCategoryGrade | undefined {
  return studentRow.categories.find((category) => category.categoryId === categoryId);
}

function positiveWeightSum(items: Array<{ weight: number }>): number {
  return items.reduce((sum, item) => sum + item.weight, 0);
}
