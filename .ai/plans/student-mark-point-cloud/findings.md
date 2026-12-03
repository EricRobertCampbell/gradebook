# Findings

Research for the student mark point-cloud chart. Requirements: `.ai/requirements/student-mark-point-cloud.md`. No ADRs or `readme/architecture/` docs. Architecture and stack notes are in `README.md`. Prior chart work: `.ai/plans/raincloud-plot/`.

## Requirements summary

- Point cloud of one student’s countable marks in a class.
- Surfaces: student class data and individual report.
- X = grade (mark percent). Y = layout-only jitter. Size = contribution percent of the final course grade (nested weights + sibling renormalisation).
- Colour by category. Cutoff, course goal (when stored), and course average (when present) on the grade axis.
- Pure shared contribution helper with Vitest coverage.
- Individual report: option to include or omit the chart when printing.
- Do not change histogram / raincloud behaviour.

## Chart stack to reuse

ECharts 6.1 is already used by:

- `src/renderer/components/WorkDistributionChart.tsx`
- `src/renderer/components/RaincloudChart.tsx`

Pattern: `init` → `ResizeObserver` → `setOption(..., true)` → dispose. Cards use `.work-distribution-chart-card` in `WorkDistributionPanel.css` (border, radius, `--paper-light`). Chart height is typically `20rem`.

Colours: `src/renderer/chart-colours.ts` reads CSS tokens. Cutoff uses error; goal uses warning. Point-cloud fills must be **by category**, not `cutoffItemStyle` (that encodes below/above cutoff).

Annotations:

- `src/shared/distribution-annotations.ts` — cutoff percent, clamped goal, highlight id, below-cutoff predicate.
- `src/renderer/distribution-mark-style.ts` — `cutoffItemStyle`, `referenceMarkLines` (Cutoff + optional Goal only).

The point cloud needs a **course-average** vertical mark as well. Extending `referenceMarkLines` must not add Average to the histogram or raincloud. Prefer an optional average argument, a separate helper (e.g. `pointCloudReferenceMarkLines`), or a thin wrapper that appends Average only for this chart.

Tooltips: `src/renderer/work-distribution-tooltip.ts` — `escapeHtml`, `readProperty` / `readString` / `readNumber`, no `as`. Mirror that for point-cloud tooltips.

`GradeDistributionPanel` is class-distribution oriented (many students, one scope). The point cloud is one student’s leaves across the course. Do **not** fold it into that panel. Add a sibling section/component next to the course-average `GradeDistributionPanel` on student class data, and a matching block on the individual report.

## Gradebook data already available

`getClassGradebook` → `ClassGradebook` (`src/shared/ipc.ts`):

- `categories: Array<GradeCategory>` — structure weights, names, nested subcategories and works.
- `students: Array<StudentGradeRow>` — per student `coursePercent`, `courseGoalMark`, category/subcategory/work grades.

`StudentWorkGrade` carries `assessment` (including **`assessment.weight`** and status), `percent`, `excused`. Averages in `src/main/database/gradebook.ts` use `assessment.weight` via `countableWorkAverage`, not `GradeWork.weight`. Contribution maths must use `assessment.weight`.

Countable rules (shared): `workCountsTowardAverage` / `assessmentCountsTowardAverage` — `counted` or `nhi`; exclude exempt, unmarked, excused coverage. `nhi` percent is `0`.

Student class data (`StudentClassDataPage.tsx`) already loads the full gradebook and the student. Individual report (`StudentClassReportPage.tsx`) keeps `row: StudentGradeRow` and `categories` — enough for the point cloud without holding every classmate.

**No IPC, schema, preload, or migration work.**

## Contribution percent (nested renormalisation)

Mirror the same tree `weightedAverage` uses in `buildStudentRow`:

1. Within a subcategory: each countable work’s share is `assessment.weight / sum(countable assessment weights in that subcategory)`.
2. Within a category: sibling set is countable subcategory percents (weight = subcategory.weight) plus countable category-level works (weight = assessment.weight). A subcategory work multiplies its within-sub share by `subcategory.weight / categorySiblingWeightSum`. A category-level work’s share is `assessment.weight / categorySiblingWeightSum`.
3. At course level: multiply by `category.weight / sum(weights of categories with non-null percent)`.

Only finite, positive weights and non-null percents participate, matching `weightedAverage`. Plotted contribution shares sum to 1 (100% of the course weight those marks represent). This is **weight share**, not mark × weight.

New pure module: `src/shared/mark-contributions.ts` (+ `.test.ts`). Input: structure categories + one `StudentGradeRow`. Output: one descriptor per countable leaf (work id, labels, category id/name, percent, contribution share 0–1).

## Axis and jitter

Reuse `raincloudAxisPercent` from `src/shared/grade-distribution.ts` for the grade axis (pin out-of-range marks to 0 or 100; tooltip keeps the true percent). Course average and goal on the axis should use the same pinning/clamping family (`goalMarkAxisPercent` already clamps goals).

`raincloudJitter` groups by drawn axis value and sorts ties by `studentId`. For one student with many works, sort ties by **`workId`** (stable). Prefer a small generalisation (key getter) or a dedicated `pointCloudJitter` beside it. Deterministic; no random. Y is layout only.

## Individual report print

- Print via `window.print()`; `.no-print` hidden in `App.css` `@media print`.
- Report page CSS already sets `print-color-adjust: exact` for tinted rows.
- No existing “include chart in print” toggle. Add a checkbox in the report actions (`no-print` chrome). Wrap the chart in a class that hides under `@media print` when the option is off. Default on/off left to `decisions.md` (prefer default **include** when the chart is on screen, so print matches what the teacher sees unless they opt out).
- Empty countable set: no chart on screen; print option must not invent one.

## Category colours

No category colour in schema/IPC. Derive a stable palette from existing CSS tokens (or a fixed ordered list of `color-mix` variants of `--accent` / semantic colours), keyed by category id order in the gradebook. Avoid cutoff (`--error`) and goal (`--colour-warning`) hues for fills. Distinguish categories from each other and from reference lines.

## Tests

Pure Vitest beside shared modules (no ECharts DOM harness), matching raincloud/grade-distribution practice:

- Nested weights, missing siblings, excused category/subcategory, nhi at 0%, single mark = 100%, equal shares, category-level + subcategory works together, non-positive weights excluded, contribution sum ≈ 1.
- Axis pinning and jitter ties by workId.
- Optional: mark-line builder includes Average only when provided.

## README

Update **Current status** in `README.md`: student class data and the individual report show a point cloud of that student’s countable marks (size = course contribution); individual report can include or omit it when printing. Leave histogram/raincloud wording intact.

## Constraints and pitfalls

1. Do not change histogram/raincloud or `weightedAverage`.
2. Use `assessment.weight`, not structure `work.weight`.
3. Course-average markLine must not leak into distribution charts.
4. Point colour is by category, not below-cutoff.
5. Jitter key must not be `studentId` for this chart.
6. Tiny contributions need a usable minimum symbol size.
7. Placement: with the **course-average** block on student class data only — not inside every category panel.
8. Print checkbox is report-only; student class data has no print toggle requirement.

## Likely new / touched files

| Path | Role |
| --- | --- |
| `src/shared/mark-contributions.ts` (+ test) | Contribution shares and point descriptors |
| `src/shared/grade-distribution.ts` (+ test) | Jitter generalisation or `pointCloudJitter` |
| `src/renderer/components/MarkPointCloudChart.tsx` (+ css) | ECharts scatter |
| `src/renderer/components/MarkPointCloudPanel.tsx` (+ css) | Empty state + labelled chart |
| `src/renderer/distribution-mark-style.ts` (+ test) | Average-capable reference lines for this chart only |
| `src/renderer/StudentClassDataPage.tsx` | Mount panel by course average |
| `src/renderer/StudentClassReportPage.tsx` (+ css) | Mount panel + print option |
| `README.md` | Current status |
