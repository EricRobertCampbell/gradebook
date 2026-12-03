# Requirements

GitHub issue: [#45 — Display goal mark (when present) on the individual student report](https://github.com/EricRobertCampbell/gradebook/issues/45)

## Objective

On the individual student report for a class, show that student’s stored goal mark wherever one exists, so the teacher can read goals alongside the student’s marks and averages without leaving the report.

## Background

The teacher is the only user. They set goal marks on the class grade table for an enrolled student at one or more of four scopes: the whole course, a category, a sub-category, or a piece of work. A goal is optional. Clearing it removes the stored value. Goals are already loaded with the class gradebook and already appear on the distribution charts when a goal is stored for that student and scope.

The individual report (`#/<student-id>/<class-id>/individualreport`) is opened from the class grade table or the student page. It shows one enrolled student’s marks for one class: assessment name, weight, score, maximum, and percent for each work row, with category, sub-category, and course summary rows. The same table is what Print report prints. It does not show goal marks today, even when the gradebook row for that student already carries them.

## Functional Requirements

1. **Requested.** When a goal mark is stored for the student and the course on this report, the course summary shows that goal.
2. **Requested.** When a goal mark is stored for the student and a category on this report, that category’s summary shows that goal.
3. **Requested.** When a goal mark is stored for the student and a sub-category on this report, that sub-category’s summary shows that goal.
4. **Requested.** When a goal mark is stored for the student and a piece of work on this report, that work’s row shows that goal.
5. **Requested.** Goals appear in a dedicated Goal column beside Percent, not mixed into the assessment name or notes, so they line up and print cleanly.
6. **Requested.** Only rows that have a stored goal show a goal in that column. Rows without a stored goal do not reserve or display an empty goal cell. If the report has no goals at all, there is no Goal column.
7. **Requested.** When a goal and a percent both exist for the same scope, the report makes it easy to tell whether the student is at, above, or below the goal.
8. **Requested.** The report uses the goal fields already returned on the class gradebook student row. It does not fetch goals through a separate channel.
9. **Implied.** When no goal is stored for a given scope, that scope does not present a goal value on the report.
10. **Implied.** The goal shown for a scope is the same stored goal the grade table and distribution charts use for that student and scope. The report does not invent or recompute a goal.
11. **Implied.** Goals on the report are read-only. Setting or clearing a goal stays on the class grade table.
12. **Implied.** Printed output of the individual report includes the same goal values and at/above/below cues that appear on screen.
13. **Implied.** Exempt, not-handed-in, missing, and ordinary mark presentation stay as they are. Showing a goal does not change how the score or percent for that row is displayed.
14. **Implied.** When a scope has a goal but no percent yet, the goal still appears and no at/above/below comparison is shown for that scope.

## Non-functional Requirements

1. Goal values on the report must be readable as percents in the same way other percents on the report are read.
2. Adding goals must not make the on-screen or printed report hard to scan for marks and averages.
3. All data stays on the teacher’s machine. The report does not send goal marks elsewhere.

## Business Rules

1. A goal exists for a student and scope only when one is stored. Absence of a goal is not the same as a goal of zero.
2. Goals may exist independently at course, category, sub-category, and work scope. Showing one does not require or imply the others.
3. The report covers one student in one class. Goals for other students or other classes do not appear.
4. At, above, or below the goal is decided by comparing that scope’s percent to that scope’s stored goal. No comparison is shown when either value is missing.

## Acceptance Criteria

1. With a course goal stored for the student, the course row on the individual report shows that goal in the Goal column; with none stored, the course row shows no goal cell.
2. With a category, sub-category, or work goal stored for the student, the matching row shows that goal in the Goal column; with none stored, that row shows no goal cell.
3. A report that has goals at more than one scope shows each of those goals on its own row in the Goal column.
4. A report with no stored goals for that student has no Goal column and looks as it does today with respect to goals.
5. Goal values are not placed in the assessment name or notes; they appear under Goal beside Percent.
6. When a row has both a goal and a percent, the teacher can tell whether the percent is at, above, or below the goal.
7. Print report includes every goal and comparison cue that is visible on screen for that report.
8. Changing a goal on the class grade table and reopening (or reloading) the individual report shows the updated goal, or no goal after it was cleared, using the gradebook data already loaded for the report.
9. Score, maximum, percent, weight, exempt, and NHI presentation on the report are unchanged aside from the addition of goals where present.

## Edge Cases

- Only a work goal is stored: that work row shows a goal; category, sub-category, and course rows show none; the Goal column is present because at least one goal exists.
- Only a course goal is stored: the course row shows a goal; other rows show none.
- Every visible scope has a goal: each of those rows shows its own goal.
- The student has marks but no goals: there is no Goal column.
- The student has a goal on a scope whose percent is still empty (no countable mark yet): the goal still appears for that scope with no at/above/below cue.
- A percent exists with no goal for that scope: no goal cell and no comparison for that scope.
- A goal outside the usual 0–100% range remains the stored value shown for that scope; the report does not invent a different goal. Comparison still uses that stored value and the scope’s percent.

## Out of Scope

- Editing, adding, or clearing goals from the individual report.
- Showing classmates’ goals, class averages of goals, or goal progress charts on the report.
- Changing how goals are entered on the class grade table.
- Changing distribution-chart goal lines.
- New goal scopes beyond course, category, sub-category, and work.
- Parent-facing or exported report formats beyond the existing on-screen report and its print output.

## Suggested Improvements

None remaining. Earlier suggestions were accepted into Functional Requirements (dedicated Goal column for rows with goals only; at/above/below cue; reuse gradebook goal fields).

## Open Questions

None. Earlier questions were resolved: goals only on rows that have one; out-of-range goals show the stored value; goal-versus-actual comparison is in scope.

## Assumptions

1. “The individual student report” means `StudentClassReportPage` at `#/<student-id>/<class-id>/individualreport`, including Print report.
2. “Goal mark (when present)” means any stored goal for this student at course, category, sub-category, or work scope on that class—not only the course goal.
3. The issue title’s singular “goal mark” is about showing each stored goal where it applies, not about supporting only one goal on the whole report.
4. Accepting the dedicated Goal column together with “only on ones that have one” means: use a Goal column for layout when the report has at least one goal, show values only on rows that have a stored goal, and do not show blank goal cells on other rows.
5. No change to goal storage, IPC, or entry UI is required; the report reads goals from the class gradebook student row it already loads.

## Revision history

- Updated after human answers on the first requirements draft: goals only on rows that have a stored goal; accepted dedicated Goal column (reconciled with that rule), at/above/below comparison, and reuse of gradebook goal fields into Functional Requirements; cleared Suggested Improvements and Open Questions.
