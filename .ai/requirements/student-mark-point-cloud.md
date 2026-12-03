# Requirements

## Objective

Give the teacher a point-cloud chart of one student’s marks in a class, with grade on the x-axis and each point’s size showing what percent of the final course grade that mark contributes.

Source: [GitHub issue 48](https://github.com/EricRobertCampbell/gradebook/issues/48).

## Background

The primary user is the teacher using the local desktop gradebook.

Today, charts show **class distributions** of countable marks: a histogram and a raincloud on class data (`#/<class-id>/data`), work data (`#/<class-id>/data/<work-id>`), and student class data (`#/<student-id>/<class-id>/data`). On student class data those charts still compare the selected student to the class; they do not plot that student’s own marks as a set of points sized by course weight.

Course averages are nested weighted averages: category weights feed the course; within a category, sub-category weights and category-level work assessment weights feed the category; within a sub-category, work assessment weights feed the sub-category. Only countable assessments (`counted` or `nhi`) enter those averages. Exempt and unmarked assessments are left out. Excusing a category or sub-category for a student drops the covered work out of that student’s averages. Not handed in counts as zero. When some siblings are missing, the average renormalises over the marks that still count.

The individual report (`#/<student-id>/<class-id>/individualreport`) lists that student’s results and links to student class data. It does not draw distribution charts today. Student class data is the existing individual-student chart surface. The individual report supports printing; interactive chrome is already a known print concern for that page.

Issue 48 asks for a **new graph type** for an individual student: a point cloud of all of their marks, with point size equal to the normalized contribution of that score to the final course mark.

## Functional Requirements

1. **Requested** — For one student in one class, the teacher can see a point-cloud chart of that student’s marks.
2. **Requested** — The chart appears on student class data and on the individual report for that student and class.
3. **Requested** — Each point is one of that student’s marks included in the chart.
4. **Requested** — The x-axis is grade (the mark percent).
5. **Requested** — The y-axis is layout-only jitter so points that share a grade do not sit on top of each other. It is not a second data measure.
6. **Requested** — The size of each point encodes what percent of the final course grade that mark contributes. That share accounts for the assessment weight, its category and sub-category weights, and how many other assessments (and sibling categories or sub-categories) currently count with it, matching how the course average renormalises.
7. **Requested** — Points are coloured by category so the teacher can see structure at a glance while size shows course contribution.
8. **Requested** — The chart draws the pass cutoff on the grade axis, matching the cutoff used on distribution charts.
9. **Requested** — When that student has a stored course goal, the chart marks that goal on the grade axis.
10. **Requested** — The chart marks that student’s course average on the grade axis when a course average exists.
11. **Requested** — Normalized course-contribution shares are computed by a pure shared helper covered by automated tests beside the existing grade maths.
12. **Requested** — On the individual report, the teacher can choose whether the point cloud is included when printing the report.
13. **Implied** — The chart is about that one student’s marks. It is not a class distribution of one piece of work.
14. **Implied** — Larger points mean a greater percent of the final course grade than smaller points on the same chart.
15. **Implied** — The teacher can tell which mark a point belongs to (work name and enough context to locate it in the grading structure).
16. **Implied** — The teacher can read the mark’s percent and its contribution percent of the final course grade without leaving the chart (for example from a tooltip or equivalent inspection).
17. **Implied** — Marks that do not count toward the course average are not plotted.
18. **Implied** — When the student has no marks that count toward the course average, the chart is not drawn and an empty message is shown instead.
19. **Implied** — Changing that student’s countable marks, assessment weights, category or sub-category weights, or excuses updates the point cloud so sizes and membership stay consistent with the course average.
20. **Implied** — The existing histogram and raincloud behaviour is unchanged.
21. **Implied** — On student class data, the point cloud sits with the course-average view (above or beside the course-average histogram and raincloud pair).
22. **Implied** — Cutoff, goal, and course-average marks use the same meanings as elsewhere: cutoff at 60%, goal only when stored for that student and course, course average from the current gradebook row.
23. **Implied** — Jitter does not change the grade position of a point. Two marks at the same percent remain at that percent on the x-axis.
24. **Implied** — The print option affects only whether the point cloud is part of the printed individual report. On-screen display on that page still follows whether the student has countable marks.
25. **Implied** — Choosing to omit the point cloud from print leaves the rest of the individual report printout unchanged.

## Non-functional Requirements

- The chart uses scores and weights already on the teacher’s machine. It does not send data elsewhere.
- The chart remains readable on student class data and on the individual report.
- Point sizes stay distinguishable for typical class structures (several works with unequal weights) without depending on a legend that names every work.
- Category colours stay distinguishable from each other and from the cutoff, goal, and course-average marks.
- The print option is available from the individual report without opening student class data.

## Business Rules

- Course, category, and sub-category percents stay the nested weighted averages already used by the gradebook. This chart does not change how averages are calculated.
- A mark counts toward averages only when the assessment status is `counted` or `nhi`, the work is not excused for that student through a category or sub-category excuse, and the assessment otherwise participates in averages as today.
- Not handed in remains a countable zero.
- Exempt and unmarked assessments stay out of averages and out of this chart.
- A plotted mark’s contribution percent is the share of the final course grade that mark carries among that student’s currently countable marks: assessment weight, sub-category weight, and category weight all participate, and missing siblings renormalise the share the same way the course average does. The contribution percents of the plotted marks sum to 100% of the course weight represented by those marks.
- Contribution percent is the weight share of the final grade, not the mark percent multiplied by that share.
- The pass cutoff stays 60%.
- A course goal is the goal already stored for that student and the course. No stored goal means no goal mark.
- The course-average reference is that student’s current course percent when one exists.
- The y position of a point is layout jitter only. It does not encode weight, date, category, or any other gradebook field.

## Acceptance Criteria

- On student class data and on the individual report, a student with at least one countable mark in the class sees a point-cloud chart with one point per countable mark.
- On that chart, grade (mark percent) is the x-axis and the y-axis is layout jitter only.
- Two marks at the same grade are both visible and do not occupy the identical drawn position.
- On that chart, a mark that contributes a larger percent of the final course grade is drawn larger than a mark that contributes a smaller percent.
- Two marks in the same category share one category colour; marks in different categories use different colours.
- The pass cutoff is marked on the grade axis. When a course goal is stored, it is marked. When a course average exists, it is marked.
- Inspecting a point identifies the work (and category or sub-category context when needed), the mark percent, and the contribution percent of the final course grade.
- A student with no countable marks in the class sees the empty message and no point cloud on both surfaces.
- Exempt marks, unmarked assessments, and work covered by an excuse for that student do not appear as points.
- A not-handed-in mark appears as a point at 0% when it counts toward the average, with size from its contribution percent of the final course grade.
- Changing an assessment weight or a parent category or sub-category weight, or leaving siblings unmarked, changes relative point sizes to match the new contribution percents.
- Automated tests cover the pure contribution-share helper for nested weights and missing siblings.
- On the individual report, the teacher can include the point cloud in a printout and can omit it from a printout.
- Histogram and raincloud charts on class data, work data, and student class data still behave as they do today.

## Edge Cases

- A single countable mark: one point that contributes 100% of the plotted course weight; jitter still places it on the layout axis.
- Two marks with equal contribution percent: equal point sizes.
- Several marks at the same percent: distinct jitter offsets so each remains visible and inspectable.
- A mark with a very small contribution beside a dominant assessment: both remain visible; the small point is still inspectable.
- Nested structure with category-level works and sub-category works together: each countable assessment still gets one point and a contribution percent that matches its path into the course average.
- Missing siblings (some works unmarked or exempt): contribution percents reflect only the marks that currently count, consistent with how the course average renormalises today.
- Percent outside 0–100% after adjustments: the mark is still plotted if it counts; how it sits on the grade axis follows the axis rules chosen in planning.
- No stored course goal: cutoff and course average (when present) still appear; no goal mark.
- No course average yet while countable marks exist: points still plot; the course-average reference is omitted until an average exists.
- A class with one category: every point shares that category colour; size still distinguishes contribution.
- Zero or non-positive weights on a path that already excludes the mark from averages: that mark is not plotted.
- Individual report with no countable marks: no point cloud on screen; the print option does not invent a chart for print.
- Print with the chart omitted: the printed report has no point cloud and still includes the rest of the report content.

## Out of Scope

- Replacing or removing the histogram or raincloud.
- Class-wide or multi-student point clouds.
- Changing how course, category, or sub-category averages are calculated.
- Changing assessment statuses, excuses, or weight editing workflows.
- A separate export of the point cloud outside the individual report’s print flow.
- New graph types beyond this point cloud.
- Per-category mode (points sized only within one category).
- Plotting category or sub-category average rows as points.
- A second data measure on the y-axis.

## Suggested Improvements

None. The earlier proposals were accepted and moved into Functional Requirements. Placement on both student class data and the individual report is recorded as **Requested**.

## Open Questions

None.

## Assumptions

- “Point cloud” means a scatter of one point per included mark, with grade on x, layout jitter on y, and size encoding contribution percent of the final course grade. Exact geometry, jitter algorithm, and library choices are left to planning.
- Contribution percent is the effective weight share of the final course grade for that countable assessment after nested weights and sibling renormalisation. It is not mark-percent × weight share.
- Leaf assessments are the marks in “all of their marks,” not category or sub-category summary rows.
- Countable-mark rules match the distribution charts: `counted` and `nhi` only; exempt, unmarked, and excused coverage stay out.
- The chart is additive. It does not replace the histogram or raincloud.
- Colour-by-category means one colour per category for leaf points in that category. Sub-category is available in inspection text; it is not a second colour encoding unless planning finds category colour alone insufficient.
- The individual-report print option is a control on that page (or in its print flow). Default on/off and whether the choice is remembered across visits are left to planning.
- A dedicated file export of the chart stays out of scope; optional inclusion in the individual report printout is in scope.

## Changes

- Placement: chart required on **both** student class data and the individual report.
- X-axis: grade (mark percent).
- Y-axis: layout-only jitter (not a data measure).
- Contribution: percent of the final course grade that mark contributes, including assessment, category, and sub-category weights and sibling renormalisation; not mark × weight.
- Individual report print: teacher can choose to include or omit the point cloud.
- Accepted suggested improvements and moved them into Functional Requirements as **Requested**: category colour, pass cutoff, course goal, course-average reference, pure tested contribution helper, and student-class-data placement (now alongside the individual report).
- Suggested Improvements is now empty.
- Open Questions is now empty.
