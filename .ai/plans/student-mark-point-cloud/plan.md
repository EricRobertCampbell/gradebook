# Plan

Status: Done

Approved on 2026-12-03 by `/runthrough-feature` after `/review-plan` (non-blocking review; important issues folded into the checklist). Implementation completed the same day; `npm run check` passed.

## Objective

Show a point-cloud chart of one student’s countable marks, with grade on the x-axis, layout jitter on y, and point size equal to each mark’s contribution percent of the final course grade. Place it on student class data and the individual report, with an option to include or omit it when printing the report.

Requirements: `.ai/requirements/student-mark-point-cloud.md`.

## Scope

- Pure shared contribution-share helper and tests.
- Point-cloud chart (ECharts) and a small panel for empty / labelled chart.
- Mount on student class data beside the course-average distribution pair.
- Mount on the individual report with a print include/omit control.
- Category colours, cutoff, course goal, and course-average references.
- README current-status update.

Requirements coverage:

| Requirement                                     | Where this plan meets it                                              |
| ----------------------------------------------- | --------------------------------------------------------------------- |
| 1–3. Point cloud of that student’s marks        | `markContributionPoints` + chart; one point per countable leaf        |
| 2. Both surfaces                                | `StudentClassDataPage`, `StudentClassReportPage`                      |
| 4. X = grade                                    | Scatter x from `raincloudAxisPercent`                                 |
| 5. Y = jitter                                   | `pointCloudJitter` by workId                                          |
| 6. Size = contribution % of final grade         | `symbolSize` from contribution share                                  |
| 7. Colour by category                           | Stable palette by category id/order                                   |
| 8–10. Cutoff, goal, course average              | Point-cloud-only reference lines                                      |
| 11. Pure tested helper                          | `src/shared/mark-contributions.ts` + Vitest                           |
| 12. Print option                                | Checkbox on individual report; print CSS hide when off                |
| Implied empty / countable / no histogram change | Empty message; reuse countable rules; leave distribution charts alone |

## Out of scope

- Changing histogram, raincloud, or average formulae.
- Class-wide or multi-student point clouds.
- Per-category mode; plotting category/subcategory aggregate rows.
- Schema, IPC, preload, or migrations.
- Dedicated file export of the chart.
- Persisting the print checkbox across sessions.

## Architectural approach

Renderer + pure shared helpers only. Pages already hold `ClassGradebook` or `categories` + `StudentGradeRow`.

1. Compute leaf contribution shares in `src/shared/mark-contributions.ts`, mirroring nested `weightedAverage` renormalisation and using `assessment.weight`.
2. Draw an ECharts scatter in `MarkPointCloudChart`, with layout jitter, category colours, and reference lines (cutoff, optional goal, optional course average).
3. Wrap empty state and label in `MarkPointCloudPanel`.
4. Wire into student class data (course-average section) and individual report (plus print toggle).

## Affected systems

- Shared grade maths.
- Renderer charts and two student pages.
- README current status.

No database, preload, or IPC.

## Affected files and modules

- `src/shared/mark-contributions.ts` / `.test.ts` — new.
- `src/shared/grade-distribution.ts` / `.test.ts` — `pointCloudJitter` (or keyed generalisation).
- `src/renderer/distribution-mark-style.ts` / `.test.ts` — new point-cloud reference-line helper (Cutoff + optional Goal + optional Course average); leave `referenceMarkLines` unchanged.
- `src/renderer/components/MarkPointCloudChart.tsx` / `.css` — new.
- `src/renderer/components/MarkPointCloudPanel.tsx` / `.css` — new.
- `src/renderer/StudentClassDataPage.tsx` — mount panel.
- `src/renderer/StudentClassReportPage.tsx` / `.css` — mount panel + print option.
- `README.md` — current status.

## Data changes

None.

## IPC / contract changes

None.

## Renderer changes

- New chart and panel components; colocated CSS; British English copy.
- Student class data: render `MarkPointCloudPanel` with the course-average block (above or below the existing course `GradeDistributionPanel`; prefer **above** the histogram/raincloud pair so the student’s own marks lead, then the class distribution).
- Individual report: same panel; checkbox “Include point cloud when printing” in `.no-print` actions; chart wrapper class respects print visibility.
- Tooltips: work name, category (and subcategory when present), mark percent, contribution percent of final grade.
- `role="img"` aria-label naming the point cloud and mentioning goal/average when shown.

## Main-process and database changes

None.

## Testing strategy

Vitest pure tests:

- Contribution shares: nested paths, missing siblings, excuses, nhi, single mark, equal weights, mixed category-level and subcategory works, sum to 1, exclude non-countable.
- Jitter: same-grade ties get distinct offsets ordered by workId; unique grade → offset 0.
- Reference-line helper: Average present only when supplied; existing histogram/raincloud callers unchanged.

No ECharts DOM harness.

## Migration and backwards compatibility

N/A. Additive UI.

## Security considerations

Local-only student marks already on the page. No new IPC. Print toggle does not expose data beyond the existing report.

## Observability and analytics

None.

## Deployment considerations

None beyond normal app release.

## Relevant architecture docs and ADRs

- `README.md` Architecture / Databases / Stack.
- `.agents/skills/code-review/references/conventions.md`.
- No ADRs under `readme/adr/`.

## Open questions

None product-level. Implementation constants (symbol size range, palette list, panel above vs below distribution) are in `decisions.md`.

## Assumptions

See `decisions.md`. Print checkbox defaults to include; not persisted. Panel sits above the course histogram/raincloud on student class data.
