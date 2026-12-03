# Decisions

## Decision: renderer and shared helpers only

No IPC, schema, preload, or main-process change. `ClassGradebook` / `StudentGradeRow` already expose assessment weights, percents, excuses, course percent, and course goal.

Alternatives considered: a dedicated IPC endpoint for contributions. Rejected — pure client maths matches the raincloud approach and keeps one source of truth with existing averages.

## Decision: dedicated panel, not inside GradeDistributionPanel

`GradeDistributionPanel` builds a class distribution for one scope. The point cloud is one student’s leaves across the course. A sibling `MarkPointCloudPanel` avoids twisting the distribution panel API.

## Decision: contribution helper owns the tree walk

`markContributionPoints(categories, studentRow)` in `src/shared/mark-contributions.ts` walks the same nesting as `buildStudentRow` / `weightedAverage` and returns leaf descriptors with `contribution` in `0–1`. Callers multiply by 100 only for display.

## Decision: pin grade axis like the raincloud

Reuse `raincloudAxisPercent` for mark x positions. Course average on the axis uses the same pinning for out-of-range values. Goals keep using `goalMarkAxisPercent`. Tooltips show true stored percents via `formatGradePercent`.

## Decision: jitter keyed by workId

Add `pointCloudJitter` (or generalise `raincloudJitter` with a key) that groups by drawn axis percent and orders ties by `workId`. Do not sort by `studentId`.

## Decision: category colour palette from tokens

Stable colours from an ordered list of CSS-derived fills (accent and semantic mixes), assigned by category order in the gradebook structure. Never reuse cutoff or goal line colours for fills.

## Decision: course-average markLine is point-cloud only

Add a dedicated helper (e.g. `pointCloudReferenceMarkLines`) so Average is drawn on the point cloud without changing `referenceMarkLines` or its histogram/raincloud callers.

## Decision: symbol size maps contribution with a floor

Map contribution share to ECharts `symbolSize` with a minimum size so tiny shares stay visible and inspectable, and a maximum so one dominant assessment does not fill the card. Exact numbers left to implementation; document chosen constants beside the chart.

## Decision: print option defaults to include

On the individual report, default the “include point cloud when printing” checkbox to **on** when the chart is shown, so print matches the on-screen report unless the teacher opts out. Do not persist the choice across visits in this change (session state on the page is enough).

Labelled as decision during `/runthrough-feature` (requirements left default to planning).

## Assumption: British English copy

Visible labels use British spelling where relevant (`colour` only in code tokens already established; user-facing “point cloud”, “Include point cloud when printing”, empty message in British English).

## Assumption: empty message wording

Use a short empty message such as “No countable marks yet for this course average.” Exact string may be tuned in implementation to match nearby copy tone.
