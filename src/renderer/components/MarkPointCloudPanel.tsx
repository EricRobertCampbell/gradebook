import type { GradeCategory, StudentGradeRow } from "../../shared/ipc";
import { markContributionPoints } from "../../shared/mark-contributions";
import { MarkPointCloudChart } from "./MarkPointCloudChart";
import "./MarkPointCloudPanel.css";

export function MarkPointCloudPanel({
  categories,
  studentRow,
  emptyMessage = "No countable marks yet for this course average.",
  omitFromPrint = false,
}: {
  categories: Array<GradeCategory>;
  studentRow: StudentGradeRow;
  emptyMessage?: string;
  omitFromPrint?: boolean;
}) {
  const points = markContributionPoints(categories, studentRow);
  const categoryOrder = categories.map((category) => category.id);
  const className = omitFromPrint
    ? "mark-point-cloud mark-point-cloud--omit-print"
    : "mark-point-cloud";

  return (
    <section className={className}>
      <h2>Mark point cloud</h2>
      {points.length === 0 ? (
        <p className="muted">{emptyMessage}</p>
      ) : (
        <>
          <h3 className="mark-point-cloud-chart-label">This student’s marks</h3>
          <div className="mark-point-cloud-chart-card">
            <MarkPointCloudChart
              points={points}
              categoryOrder={categoryOrder}
              courseAverage={studentRow.coursePercent}
              goalMark={studentRow.courseGoalMark}
            />
          </div>
        </>
      )}
    </section>
  );
}
