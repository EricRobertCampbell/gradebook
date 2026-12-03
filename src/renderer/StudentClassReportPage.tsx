import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  assessmentHasVisibleMark,
  formatGradePercent,
  formatWeightPercent,
  markEntryValue,
  markPresentation,
} from "../shared/grades";
import { sortCategoryChildren } from "../shared/grading-order";
import type {
  Class,
  ClassGradebook,
  GradeCategory,
  GradeSubcategory,
  GradeWork,
  SchoolYear,
  Student,
  StudentGradeRow,
  StudentWorkGrade,
} from "../shared/ipc";
import { markContributionPoints } from "../shared/mark-contributions";
import { personDisplayName, personFullName } from "../shared/person-name";
import { getClassById } from "./classes";
import "./components/common/ActionButton.css";
import "./components/common/BackLink.css";
import { ErrorDisplay } from "./components/common/ErrorDisplay";
import { GraphIcon } from "./components/common/icons/GraphIcon";
import "./components/common/icons/icon-button.css";
import { MarkPointCloudPanel } from "./components/MarkPointCloudPanel";
import { describeError, type DisplayError } from "./errors";
import { numberInputValue } from "./form-numbers";
import { getClassGradebook } from "./grading";
import { classPath, parseRouteId, studentClassDataPath, studentPath } from "./paths";
import { getSchoolYear } from "./school-years";
import "./StudentClassReportPage.css";
import { workReportDetails } from "./student-class-report-details";
import { getStudent } from "./students";

export function StudentClassReportPage() {
  const { studentId: studentIdParam, classId: classIdParam } = useParams();
  const studentId = parseRouteId(studentIdParam);
  const classId = parseRouteId(classIdParam);
  const [student, setStudent] = useState<Student | null>(null);
  const [schoolYear, setSchoolYear] = useState<SchoolYear | null>(null);
  const [schoolClass, setSchoolClass] = useState<Class | null>(null);
  const [row, setRow] = useState<StudentGradeRow | null>(null);
  const [categories, setCategories] = useState<ClassGradebook["categories"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DisplayError | null>(null);
  const [includePointCloudInPrint, setIncludePointCloudInPrint] = useState(true);

  const loadReport = useCallback(async () => {
    if (!studentId || !classId) {
      setError("That individual report was not found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [loadedStudent, loadedClass] = await Promise.all([
        getStudent({ id: studentId }),
        getClassById({ id: classId }),
      ]);
      const year = await getSchoolYear({ id: loadedClass.schoolYearId });
      const gradebook = await getClassGradebook({
        schoolYearName: year.name,
        internalName: loadedClass.internalName,
      });
      const studentRow = gradebook.students.find((item) => item.student.id === loadedStudent.id);

      if (!studentRow) {
        throw new Error("That student is not enrolled in this class.");
      }

      setStudent(loadedStudent);
      setSchoolYear(year);
      setSchoolClass(loadedClass);
      setRow(studentRow);
      setCategories(gradebook.categories);
    } catch (caught) {
      setStudent(null);
      setSchoolYear(null);
      setSchoolClass(null);
      setRow(null);
      setCategories([]);
      setError(describeError(caught, "That individual report was not found."));
    } finally {
      setLoading(false);
    }
  }, [classId, studentId]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const classHref = schoolClass && schoolYear ? classPath(schoolYear.id, schoolClass.id) : "/";
  const studentHref = studentId ? studentPath(studentId) : "/";
  const dataHref = studentId && classId ? studentClassDataPath(studentId, classId) : studentHref;
  const pointCloudPoints = row ? markContributionPoints(categories, row) : [];
  const hasPointCloudPoints = pointCloudPoints.length > 0;

  return (
    <>
      <div className="individual-report-heading">
        <div>
          <p className="eyebrow">Individual report</p>
          <h1>{student ? personDisplayName(student) : "Student"}</h1>
          {student && personFullName(student) !== personDisplayName(student) ? (
            <p className="individual-report-fullname">{personFullName(student)}</p>
          ) : null}
          {schoolClass && schoolYear ? (
            <p className="lede">
              {schoolClass.displayName} · {schoolYear.name}
            </p>
          ) : null}
        </div>
        {row ? (
          <div className="individual-report-actions no-print">
            <Link to={dataHref} className="icon-button" aria-label="Student class data">
              <GraphIcon />
            </Link>
            {hasPointCloudPoints ? (
              <label className="individual-report-print-option">
                <input
                  type="checkbox"
                  checked={includePointCloudInPrint}
                  onChange={(event) => setIncludePointCloudInPrint(event.target.checked)}
                />
                Include point cloud when printing
              </label>
            ) : null}
            <button
              type="button"
              className="action-button action-button--secondary"
              onClick={() => window.print()}
            >
              Print report
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <p className="muted" aria-live="polite">
          Loading report…
        </p>
      ) : null}

      <ErrorDisplay error={error} />

      {row ? (
        <MarkPointCloudPanel
          categories={categories}
          studentRow={row}
          points={pointCloudPoints}
          omitFromPrint={!includePointCloudInPrint}
        />
      ) : null}

      {row ? <IndividualReportTable categories={categories} row={row} /> : null}

      <p className="back-link no-print">
        <Link to={classHref}>Back to class</Link>
        {" · "}
        <Link to={studentHref}>Back to student</Link>
      </p>
    </>
  );
}

function IndividualReportTable({
  categories,
  row,
}: {
  categories: Array<GradeCategory>;
  row: StudentGradeRow;
}) {
  return (
    <div className="individual-report-table-wrap">
      <table className="individual-report-table">
        <thead>
          <tr>
            <th scope="col">Assessment</th>
            <th scope="col">Weight</th>
            <th scope="col">Score</th>
            <th scope="col">Maximum</th>
            <th scope="col">Percent</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category, categoryIndex) => {
            const categoryGrade = row.categories[categoryIndex];

            return (
              <CategoryReportRows
                key={category.id}
                category={category}
                percent={categoryGrade?.percent ?? null}
                subcategoryGrades={categoryGrade?.subcategories ?? []}
                workGrades={categoryGrade?.works ?? []}
              />
            );
          })}
          <tr className="individual-report-total">
            <th scope="row">Course</th>
            <td />
            <td />
            <td />
            <td>{formatGradePercent(row.coursePercent)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function CategoryReportRows({
  category,
  percent,
  subcategoryGrades,
  workGrades,
}: {
  category: GradeCategory;
  percent: number | null;
  subcategoryGrades: StudentGradeRow["categories"][number]["subcategories"];
  workGrades: Array<StudentWorkGrade>;
}) {
  return (
    <>
      <tr className="individual-report-category">
        <th scope="row">
          <span>{category.name}</span>
          {category.notes ? <span className="individual-report-note">{category.notes}</span> : null}
        </th>
        <td>{formatWeightPercent(category.weight)}</td>
        <td />
        <td />
        <td>{formatGradePercent(percent)}</td>
      </tr>
      {sortCategoryChildren(category.subcategories, category.works).map((child) => {
        if (child.kind === "work") {
          const workIndex = category.works.findIndex((work) => work.id === child.item.id);
          const work = child.item;
          const workGrade = workGrades[workIndex] ?? {
            workId: work.id,
            assessment: null,
            adjustments: [],
            percent: null,
            goalMark: null,
            excused: false,
          };

          return <WorkReportRow key={work.id} work={work} workGrade={workGrade} />;
        }

        const subcategory = child.item;
        const subcategoryIndex = category.subcategories.findIndex(
          (item) => item.id === subcategory.id,
        );
        const subcategoryGrade = subcategoryGrades[subcategoryIndex];

        return (
          <SubcategoryReportRows
            key={subcategory.id}
            subcategory={subcategory}
            percent={subcategoryGrade?.percent ?? null}
            workGrades={subcategoryGrade?.works ?? []}
          />
        );
      })}
    </>
  );
}

function SubcategoryReportRows({
  subcategory,
  percent,
  workGrades,
}: {
  subcategory: GradeSubcategory;
  percent: number | null;
  workGrades: Array<StudentWorkGrade>;
}) {
  return (
    <>
      <tr className="individual-report-subcategory">
        <th scope="row">{subcategory.name}</th>
        <td>{formatWeightPercent(subcategory.weight)}</td>
        <td />
        <td />
        <td>{formatGradePercent(percent)}</td>
      </tr>
      {subcategory.works.map((work, workIndex) => {
        const workGrade = workGrades[workIndex] ?? {
          workId: work.id,
          assessment: null,
          adjustments: [],
          percent: null,
          goalMark: null,
          excused: false,
        };

        return <WorkReportRow key={work.id} work={work} workGrade={workGrade} />;
      })}
    </>
  );
}

function WorkReportRow({ work, workGrade }: { work: GradeWork; workGrade: StudentWorkGrade }) {
  const presentation = workGrade.assessment
    ? markPresentation(workGrade.assessment.status, workGrade.assessment.score)
    : null;
  const details = workReportDetails(work, workGrade);
  const statusClassName = presentation
    ? [
        "individual-report-work",
        presentation.tone === "counted" ? "" : `individual-report-work--${presentation.tone}`,
        presentation.greyScore ? "individual-report-work--exempt-score" : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "individual-report-work";
  const scoreClassName = presentation?.greyScore ? "individual-report-exempt-score" : undefined;

  return (
    <tr className={statusClassName}>
      <th scope="row">
        <span>{work.name}</span>
        {details.length > 0 ? (
          <span className="individual-report-note">{details.join(" · ")}</span>
        ) : null}
      </th>
      <td>{formatWeightPercent(work.weight)}</td>
      <td className={scoreClassName}>{reportScore(workGrade)}</td>
      <td>{numberInputValue(work.maximumScore)}</td>
      <td className={scoreClassName}>
        {presentation?.code ?? formatGradePercent(workGrade.percent)}
      </td>
    </tr>
  );
}

function reportScore(workGrade: StudentWorkGrade): string {
  const assessment = workGrade.assessment;

  if (!assessment || !assessmentHasVisibleMark(assessment.status)) {
    return "—";
  }

  return markEntryValue(assessment.status, assessment.score);
}
