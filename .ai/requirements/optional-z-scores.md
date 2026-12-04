# Requirements

Source: [GitHub issue 86](https://github.com/EricRobertCampbell/gradebook/issues/86) — “Display assessment, category, and sub-category z scores (optional)”.

## Objective

A teacher can optionally turn on separate displays that show each student’s z-score for assessments, categories, sub-categories, and the course total alongside the score already shown for that scope, so they can see how a mark sits relative to the class without replacing the usual mark or percent.

## Background

The primary user is the teacher marking and reviewing a class in the local desktop gradebook.

On the class grade table (`#/<school-year-id>/<class-id>`), each enrolled student has:

- An **assessment** cell for each piece of work: an editable raw mark beside a computed percent (or a special mark such as `E` / `NHI`).
- A **sub-category** summary percent when that sub-category is shown (including when its work columns are collapsed).
- A **category** summary percent when that category is shown (including when collapsed).
- A **course** total percent.

A **Class average** row already shows the mean of the student percents that exist for each of those columns. Category, sub-category, and course percents are weighted averages of counted work. Exempt and unmarked assessments are left out of those averages; not handed in counts as zero. Excusing a category or sub-category for one student drops that scope’s percent for that student without changing stored assessments.

Distribution views (class data, work data, student class data) already summarise countable percents with a mean and median. Nothing in the product currently computes or shows a standard deviation or a z-score.

Related but separate: [GitHub issue 56](https://github.com/EricRobertCampbell/gradebook/issues/56) asks for optional class average and z-score on the **individual report**. That report remains out of scope here; this work defines a shared z-score meaning so issue 56 can reuse it later.

## Functional Requirements

1. **Requested.** The teacher can turn on a toggle that shows each student’s z-score for assessments on the class grade table.
2. **Requested.** The teacher can turn on a separate toggle that shows each student’s z-score for categories on the class grade table.
3. **Requested.** The teacher can turn on a separate toggle that shows each student’s z-score for sub-categories on the class grade table.
4. **Requested.** The teacher can turn on a separate toggle that shows each student’s z-score for the course total on the class grade table.
5. **Requested.** Assessment, category, sub-category, and course z-score displays are controlled independently. Turning one on or off does not force the others.
6. **Requested.** When a toggle is on, the z-score is shown **in addition to** the score already shown for that cell (the raw mark and/or percent the teacher already uses), not instead of it.
7. **Requested.** Z-scores use the **sample** standard deviation of the comparable student percents for that scope.
8. **Requested.** A toggle for a scope type is not offered when there are not enough students with comparable percents to compute a sample z-score for that scope type (fewer than two comparable values).
9. **Requested.** The students included in each z-score’s mean and sample standard deviation are the same students who contribute to that column’s class average today.
10. **Requested.** One shared z-score calculation (value, class mean, and sample standard deviation for a scope, with the class-average membership rules) is defined so the grade table and a later individual-report feature (issue 56) cannot disagree on membership or formula.
11. **Requested.** Each toggle’s on/off state is remembered so the teacher does not have to re-enable it every time they open the grade table.
12. **Requested.** When a z-score cannot be computed for a cell even though its scope-type toggle is available (for example the sample standard deviation is zero because every comparable percent is identical), the cell shows a clear empty state such as the existing dash, not a blank gap.
13. **Requested.** The grade table includes a short legend or accessible description that the z-score is standard deviations from the class mean for that scope, so the number is not misread as another percent.
14. **Implied.** When a toggle is off, or is not offered, the grade table looks and behaves as it does today for that scope’s marks and percents.
15. **Implied.** Turning a toggle on or off does not change stored marks, percents, weights, excuses, goals, or notes.
16. **Implied.** A z-score is only shown for a student on a scope when that student has a percent for that scope that participates in the class comparison for that scope.
17. **Implied.** When a student has no comparable percent for a scope (no mark yet, exempt-only, excused category/sub-category, or otherwise no percent), that cell does not invent a z-score.
18. **Implied.** Special assessment presentations (`E`, `NHI`, greyed exempt scores) keep their current meaning; the optional z-score does not replace those codes.
19. **Implied.** Collapsed category and sub-category summary cells follow the same optional z-score rule as expanded summary cells for that scope.
20. **Implied.** After marks change, offered toggles and shown z-scores update to match the new class comparison. A toggle that was on becomes unavailable (and z-scores for that scope type are hidden) when the class no longer has enough comparable values for that scope type.

## Non-functional Requirements

- Z-scores are computed from marks already on the teacher’s machine. They are not sent elsewhere.
- The optional display must remain usable on a dense grade table: enabling it must not make mark entry unusable.

## Business Rules

- An assessment z-score compares that student’s assessment percent for one piece of work with the other students in the same class who contribute to that work’s class average.
- A category z-score compares that student’s category percent with the other students in the same class who contribute to that category’s class average.
- A sub-category z-score compares that student’s sub-category percent with the other students in the same class who contribute to that sub-category’s class average.
- A course z-score compares that student’s course percent with the other students in the same class who contribute to the course class average.
- The class average row remains the mean display. A z-score is a student-relative value; the class average row does not need its own z-score.
- Sample standard deviation requires at least two comparable percents. With fewer than two, that scope type’s toggle is not shown.
- With two or more comparable percents and a sample standard deviation of zero, z-scores for those cells use the clear empty state rather than a numeric z-score.

## Acceptance Criteria

- With all z-score toggles off or unavailable, the class grade table shows the same mark and percent cells as today and shows no z-scores.
- Assessment, category, sub-category, and course toggles can be turned on independently.
- When the assessment toggle is on, a student who has a countable percent on a piece of work shows a z-score for that assessment **and** still shows the existing mark/percent for that work.
- When the category toggle is on, a student who has a category percent shows a z-score for that category **and** still shows the category percent.
- When the sub-category toggle is on, a student who has a sub-category percent shows a z-score for that sub-category **and** still shows the sub-category percent.
- When the course toggle is on, a student who has a course percent shows a z-score for the course total **and** still shows the course percent.
- When a scope type has fewer than two students with comparable percents, that scope type’s toggle is not offered and no z-scores of that type are shown.
- When a toggle is on and every comparable percent for a column is identical, those student cells show the clear empty state instead of a numeric z-score.
- A student with no percent on a work, category, sub-category, or course still has no invented z-score for that empty scope.
- Turning toggles on and off does not alter any saved assessment, excuse, goal, or note.
- After the teacher leaves the class and opens it again, each previously enabled toggle that is still available is still on.
- After the teacher changes marks so the class distribution for a work changes, the assessment z-scores for that work reflect the new class comparison when the assessment toggle is on.
- The mean used for each z-score matches the Class average value for that same column.
- Assistive technology or a visible legend identifies the z-score as standard deviations from the class mean for that scope.

## Edge Cases

- A class with only one enrolled student, or only one student with a percent for every column of a scope type: that scope type’s toggle is not shown.
- Some works have enough marks for a sample z-score and others do not: the assessment toggle may be offered because at least one work qualifies; works without enough comparable percents do not invent z-scores for empty or single-student columns.
- Every comparable percent in a column is identical (sample standard deviation zero): show the clear empty state for those z-score cells while the toggle remains available if another column of that type still has enough spread, or still meets the “enough students” rule for offering the toggle.
- Exempt assessments and excused category/sub-category scopes that already show no countable percent continue to show no z-score.
- Not-handed-in assessments that count as zero still have a percent of zero; they are part of the class comparison for that work when that work’s average includes them today.
- Collapsed headers that only show the summary percent still honour the toggle for that summary scope.
- Very large or sparse classes: empty scopes and partial marking must not break the table layout when toggles are on.
- A remembered toggle that becomes unavailable after marks change does not leave orphan z-score cells on screen.

## Out of Scope

- Individual report class average and z-score options ([issue 56](https://github.com/EricRobertCampbell/gradebook/issues/56)), beyond defining a shared calculation this feature and that one can both use.
- Changing how percents, weights, excuses, or class averages are calculated.
- Replacing the raw mark input with a z-score, or making z-scores editable.
- Parent- or student-facing export of z-scores beyond what the teacher already sees on the grade table.
- Distribution charts (histogram / raincloud) gaining a z-score annotation.

## Suggested Improvements

None outstanding. Earlier suggestions were accepted on 4 December 2026 and moved into Functional Requirements.

## Open Questions

1. **Medium.** For assessments, does “in addition to the raw score” mean beside the raw mark, beside the percent, or beside both?
2. **Low.** Display format for a numeric z-score (for example signed value with one or two decimal places, or a compact `z = …` label).
3. **Low.** Exact remembered-toggle scope: per class, per machine for all classes, or another boundary. The required outcome is that the teacher does not have to re-enable an available toggle every time they open the grade table.

## Assumptions

- “The described parts of the program” in the issue body means the scopes named in the title: assessment, category, and sub-category — not every screen in the app. Course total was added because the human accepted that suggested improvement.
- “Raw score” means the mark/percent the grade table already shows for that scope, which remains visible when z-scores are on.
- The feature is optional display only; it does not change grading maths.
- Issue 56 remains a separate requirements/plan track for the individual report UI; only the shared z-score calculation is required to be reusable there.
- “Don’t show the option if there aren’t enough students” means hide that scope type’s toggle when fewer than two comparable student percents exist for computing a sample z-score for that scope type.
- Stakeholder suggestion implicit in “toggle a switch”: boolean display controls on the class page. Placement of those controls is left to planning.

## Change log

- **4 December 2026.** Human answers: class grade table only; separate toggles per scope type; comparison set matches today’s class average; sample standard deviation; hide a scope type’s toggle when there are not enough students. Accepted all suggested improvements (shared calculation with issue 56, remembered toggles, course-total z-scores, dash empty state, legend/accessible description, class-average membership). Moved those into Functional Requirements and cleared Suggested Improvements. Remaining open questions are placement beside mark vs percent, display format, and exact persistence boundary.
