# Requirements

Source: [GitHub issue 86](https://github.com/EricRobertCampbell/gradebook/issues/86) — “Display assessment, category, and sub-category z scores (optional)”.

## Objective

A teacher can optionally turn on a display that shows each student’s z-score for assessments, categories, and sub-categories alongside the score already shown for that scope, so they can see how a mark sits relative to the class without replacing the usual mark or percent.

## Background

The primary user is the teacher marking and reviewing a class in the local desktop gradebook.

On the class grade table (`#/<school-year-id>/<class-id>`), each enrolled student has:

- An **assessment** cell for each piece of work: an editable raw mark beside a computed percent (or a special mark such as `E` / `NHI`).
- A **sub-category** summary percent when that sub-category is shown (including when its work columns are collapsed).
- A **category** summary percent when that category is shown (including when collapsed).
- A **course** total percent.

A **Class average** row already shows the mean of the student percents that exist for each of those columns. Category, sub-category, and course percents are weighted averages of counted work. Exempt and unmarked assessments are left out of those averages; not handed in counts as zero. Excusing a category or sub-category for one student drops that scope’s percent for that student without changing stored assessments.

Distribution views (class data, work data, student class data) already summarise countable percents with a mean and median. Nothing in the product currently computes or shows a standard deviation or a z-score.

Related but separate: [GitHub issue 56](https://github.com/EricRobertCampbell/gradebook/issues/56) asks for optional class average and z-score on the **individual report**. That report is out of scope for this specification unless the human accepts it here.

## Functional Requirements

1. **Requested.** The teacher can turn on a switch that shows each student’s z-score for assessments on the class grade table.
2. **Requested.** The same switch (or the same optional display mode) also shows each student’s z-score for categories on the class grade table.
3. **Requested.** The same switch (or the same optional display mode) also shows each student’s z-score for sub-categories on the class grade table.
4. **Requested.** When the switch is on, the z-score is shown **in addition to** the score already shown for that cell (the raw mark and/or percent the teacher already uses), not instead of it.
5. **Implied.** When the switch is off, the grade table looks and behaves as it does today for marks and percents.
6. **Implied.** Turning the switch on or off does not change stored marks, percents, weights, excuses, goals, or notes.
7. **Implied.** A z-score is only shown for a student on a scope when that student has a percent for that scope that participates in the class comparison for that scope.
8. **Implied.** When a student has no comparable percent for a scope (no mark yet, exempt-only, excused category/sub-category, or otherwise no percent), that cell does not invent a z-score.
9. **Implied.** Special assessment presentations (`E`, `NHI`, greyed exempt scores) keep their current meaning; the optional z-score does not replace those codes.
10. **Implied.** Collapsed category and sub-category summary cells follow the same optional z-score rule as expanded summary cells for that scope.

## Non-functional Requirements

- Z-scores are computed from marks already on the teacher’s machine. They are not sent elsewhere.
- The optional display must remain usable on a dense grade table: enabling it must not make mark entry unusable.

## Business Rules

- An assessment z-score compares that student’s assessment percent for one piece of work with the other students in the same class who have a comparable percent for that work.
- A category z-score compares that student’s category percent with the other students in the same class who have a comparable percent for that category.
- A sub-category z-score compares that student’s sub-category percent with the other students in the same class who have a comparable percent for that sub-category.
- The class average row remains the mean display. A z-score is a student-relative value; the class average row does not need its own z-score.
- The course total is not part of the requested scopes in issue 86 (assessment, category, sub-category only).

## Acceptance Criteria

- With the switch off, the class grade table shows the same mark and percent cells as today and shows no z-scores for assessments, categories, or sub-categories.
- With the switch on, a student who has a countable percent on a piece of work shows a z-score for that assessment **and** still shows the existing mark/percent for that work.
- With the switch on, a student who has a category percent shows a z-score for that category **and** still shows the category percent.
- With the switch on, a student who has a sub-category percent shows a z-score for that sub-category **and** still shows the sub-category percent.
- With the switch on, a student with no percent on a work, category, or sub-category still has no invented z-score for that empty scope.
- Turning the switch on and off does not alter any saved assessment, excuse, goal, or note.
- After the teacher changes marks so the class distribution for a work changes, the assessment z-scores for that work reflect the new class comparison when the switch is on.

## Edge Cases

- Only one student in the class has a percent for a scope, or every comparable percent is identical, so a standard deviation cannot be formed: no misleading z-score is shown for that scope (exact presentation left open; see Open Questions).
- Exempt assessments and excused category/sub-category scopes that already show no countable percent continue to show no z-score.
- Not-handed-in assessments that count as zero still have a percent of zero; they are part of the class comparison for that work when that work’s average includes them today.
- Collapsed headers that only show the summary percent still honour the switch for that summary scope.
- Very large or sparse classes: empty scopes and partial marking must not break the table layout when the switch is on.

## Out of Scope

- Individual report class average and z-score options ([issue 56](https://github.com/EricRobertCampbell/gradebook/issues/56)), unless the human explicitly folds that issue into this work.
- Course-total z-scores (not named in issue 86).
- Changing how percents, weights, excuses, or class averages are calculated.
- Replacing the raw mark input with a z-score, or making z-scores editable.
- Parent- or student-facing export of z-scores beyond what the teacher already sees on the grade table.
- Distribution charts (histogram / raincloud) gaining a z-score annotation, unless accepted under Suggested Improvements.

## Suggested Improvements

1. **Technical.** Define one shared z-score calculation (value, class mean, and standard deviation for a scope) used by the grade table and, later, by the individual report in issue 56, so the two features cannot disagree on membership or formula.
2. **User experience.** Remember the switch for the class (or for the session) so the teacher does not have to re-enable it every time they open the grade table.
3. **User experience.** Offer the same optional z-score on the course total column for consistency with category and sub-category summaries, even though issue 86 does not ask for it.
4. **User experience.** When a z-score cannot be computed (too few values or zero spread), show a clear empty state such as the existing dash, rather than leaving a blank gap that looks like a layout bug.
5. **User experience.** Show a short legend or accessible description of what the z-score means (standard deviations from the class mean for that scope) so the number is not misread as another percent.
6. **Technical.** Reuse the same student membership rules as today’s class-average row for each scope, so the mean behind the z-score matches the Class average the teacher already trusts.

## Open Questions

1. **High.** Confirm the surface is the **class grade table** only for this issue, with the individual report left to issue 56.
2. **High.** Confirm whether one global switch controls assessment, category, and sub-category together, or whether each scope type can be toggled separately. The issue wording (“a switch”, plural scopes) suggests one switch for all three.
3. **High.** Confirm the comparison set for each z-score: the same students who contribute to that column’s class average today, or another rule (for example, all enrolled students, or counted assessments only and never NHI).
4. **High.** Confirm the formula details the product will treat as correct: population vs sample standard deviation, and what to show when the standard deviation is zero or only one comparable value exists.
5. **Medium.** For assessments, does “in addition to the raw score” mean beside the raw mark, beside the percent, or beside both?
6. **Medium.** Should the switch state persist across visits, and if so per class, per machine, or only for the current session?
7. **Low.** Display format (for example signed value with one or two decimal places, or a compact `z = …` label).

## Assumptions

- “The described parts of the program” in the issue body means the scopes named in the title: assessment, category, and sub-category — not every screen in the app.
- “Raw score” means the mark/percent the grade table already shows for that scope, which remains visible when z-scores are on.
- The feature is optional display only; it does not change grading maths.
- Issue 56 remains a separate requirements/plan track for the individual report unless the human merges the two.
- Stakeholder suggestion implicit in “toggle a switch”: a boolean display control on the class page. That control’s exact placement and persistence are not mandated beyond the functional need to turn the display on and off.
