# Checklist

Implement in this order. Shared contribution maths and jitter come before the chart.

## Shared

- [ ] Add `markContributionPoints(categories, studentRow)` in `src/shared/mark-contributions.ts`. Return one leaf per countable assessment with work/category/subcategory labels, `percent`, `contribution` (0–1), and ids needed for colour and jitter.
- [ ] Mirror nested `weightedAverage` renormalisation; use `assessment.weight`; exclude excused / exempt / unmarked / non-positive weights.
- [ ] Add `pointCloudJitter` (or keyed jitter) grouping by `raincloudAxisPercent`, ordering ties by `workId`, deterministic offsets in `[-1, 1]`.
- [ ] Cover contribution and jitter with Vitest: nested weights, missing siblings, excuses, nhi, single mark = 1, equal shares, mixed category-level works, sum ≈ 1, same-grade jitter by workId.
- [ ] Assert an excused subcategory does not consume category sibling weight when computing contribution shares.

## Renderer helpers

- [ ] Add a dedicated point-cloud reference-line helper that draws Cutoff, optional Goal, optional Course average. Leave `referenceMarkLines` unchanged for histogram/raincloud.
- [ ] Add a stable category colour helper from chart/CSS tokens, avoiding cutoff and goal hues.
- [ ] Cover the reference-line helper with a focused test that Average appears only when provided.

## Chart and panel

- [ ] Add `MarkPointCloudChart` (ECharts scatter): x from `raincloudAxisPercent`, y from jitter, `symbolSize` from contribution with min/max floor, category colours, reference lines, tooltip, aria-label.
- [ ] Add `MarkPointCloudPanel`: empty message when no points; otherwise labelled chart card titled as this student’s mark point cloud (distinct from the class distribution pair). Colocate CSS.
- [ ] Tooltip states work name, category (and subcategory when present), mark percent, and contribution percent of the final course grade.

## Pages

- [ ] Mount the panel on `StudentClassDataPage` with the course-average section (above the course histogram/raincloud pair).
- [ ] Mount the panel on `StudentClassReportPage` using `categories` + `row`.
- [ ] Add “Include point cloud when printing” checkbox in report actions (`.no-print`); default on when the chart is shown; hide chart under `@media print` when unchecked.
- [ ] When there are no countable marks, show empty state / no chart; print option does not invent a chart.

## Docs and verification

- [ ] Update `README.md` current status for the point cloud on student class data and the individual report (including print option).
- [ ] Run `npm run test` for new tests and `npm run check` before claiming ready.
- [ ] Record commands and results in `verification.md`.
