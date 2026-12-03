# Requirements

Source: [GitHub issue 49](https://github.com/EricRobertCampbell/gradebook/issues/49) — “Individual student report - hide certain sections”.

## Objective

A teacher can leave selected categories, sub-categories, and pieces of work off the individual student report when viewing and printing it, so unfinished or unwanted sections do not appear on the printed page, while stored marks and course averages stay unchanged.

## Background

The teacher uses a local desktop gradebook. Grading is organised as class → category (unit) → sub-category → work. The individual report (`#/<student-id>/<class-id>/individualreport`) shows one enrolled student’s results for one class. The teacher opens it from the class grade table, the student page, or the student class data page.

Today the report is a single table with columns Assessment, Weight, Score, Maximum, and Percent. It always lists every category for the class, then each category’s sub-categories and work, then a Course total row with that student’s course percent. Category notes can appear under the category name; work rows can show work notes and adjustment details. Assessment notes, goals, excused state, and charts are not on this report.

Screen-only controls are the Graph link to student class data, **Print report** (`window.print()`), and back links. Print styles hide those controls; they do not change which rows print. There is no way to omit a category, sub-category, or work from the report.

On the class grade table, categories and sub-categories with more than one child can be collapsed so child work columns are hidden for that session. That collapse does not change the individual report or any stored grading structure.

The issue asks for the ability to hide “certain sections”, and gives “units that we haven't started” as the example. In this product, units are categories. The teacher has confirmed that sub-categories and individual work are also hideable sections.

## Functional Requirements

1. **Requested.** On the individual student report, the teacher can hide one or more sections so those sections do not appear on the report.
2. **Requested.** A category (unit) is a section the teacher can hide. Hiding a category removes that category’s header row and all of its nested sub-category and work rows from the report.
3. **Requested.** A sub-category is a section the teacher can hide without hiding the rest of its parent category. Hiding a sub-category removes that sub-category’s header row and its nested work rows from the report.
4. **Requested.** A piece of work is a section the teacher can hide. Hiding a piece of work removes that work’s row from the report without removing sibling work or the parent category or sub-category header.
5. **Implied.** The teacher can show a previously hidden section again before printing or leaving the page.
6. **Implied.** Hiding or showing sections does not change stored marks, weights, notes, enrolment, or the class grading structure.
7. **Requested.** Hiding sections is a visual change only. Hidden sections still count in stored averages. The Course percent on the report remains the student’s full course percent from the class gradebook, including sections that are hidden on the report.
8. **Implied.** Category and sub-category percents shown for still-visible headers remain the stored percents from the gradebook; they are not recalculated from only the visible child rows.
9. **Implied.** The on-screen report and the printed report show the same set of sections after the teacher’s hide and show choices. What the teacher sees is what Print report produces after any print warning is handled.
10. **Implied.** The Course total row remains on the report when at least one section row is still visible.
11. **Requested.** If the teacher hides every category, the report shows a notice that all categories are hidden, instead of an unexplained empty body.
12. **Implied.** Section hide and show controls are for the teacher preparing the report. They do not appear on the printed page.
13. **Requested.** Hide and show choices for a class persist across visits on that machine, including after the app is closed and reopened.
14. **Requested.** The same persisted hide set for a class is used when the teacher opens another student’s individual report for that class, so printing several students does not require setting sections up again from scratch.
15. **Requested.** When any section is hidden, the report shows a short cue that the Course percent is still the full-course figure.
16. **Implied.** That full-course cue appears on screen and on the printed report, so a parent reading the printout is not led to think the total covers only the visible sections.
17. **Requested.** The teacher has a single control that hides every category that has no countable marks in the class (units not yet started), without changing the grading structure.
18. **Implied.** That bulk-hide control is still an explicit teacher action; the product does not hide unfinished units on its own.
19. **Requested.** When the teacher chooses Print report while one or more sections are hidden, the app shows a warning that the printout will omit those sections.
20. **Implied.** That warning does not block printing. The teacher can continue and print, or cancel and stay on the report.
21. **Implied.** The print warning and the all-categories-hidden notice do not appear as interactive controls on the printed page; only the agreed full-course cue and the visible report content print.

## Non-functional Requirements

- Hide and show choices stay on the teacher’s machine with the rest of the local gradebook workflow. They do not require a network service.
- Persisted hide choices remain available offline.
- Preparing a report for print remains usable offline.

## Business Rules

- Report sections the teacher can hide are categories, sub-categories, and pieces of work. The issue’s “units” map to categories.
- Hiding a section only changes what the individual report shows and prints. Stored averages, the grade table, and student class data are unchanged.
- The Course percent on the report is always the student’s full course percent from the class gradebook, even when sections are hidden.
- Visible category and sub-category percent cells keep their stored values; hiding child rows does not reweight those headers for the report.
- Hide choices are stored per class on the local machine and apply to every student’s individual report for that class.
- Collapsing columns on the class grade table is separate from hiding sections on the individual report.
- Bulk-hiding categories with no countable marks in the class does not delete or archive those categories.

## Acceptance Criteria

- Given an individual report for a class with at least two categories, when the teacher hides one category, that category’s name, weight, percent, notes, sub-categories, and work rows are absent from the on-screen report.
- When the teacher hides one sub-category, that sub-category and its work rows are absent, and the rest of the parent category remains.
- When the teacher hides one piece of work, only that work row is absent; its parent header and sibling rows remain when they are still shown.
- When the teacher then chooses Print report and continues past the warning, the printed page omits the same hidden sections.
- When the teacher shows a hidden section again, its rows return on screen and on a subsequent print.
- After hiding a section on the report, the class grade table still shows that structure, and stored marks and averages for that section are unchanged.
- With one or more sections hidden, the Course percent on the report still matches the student’s full course percent from the gradebook.
- With one or more sections hidden, the full-course cue is visible on screen and on the printed report.
- Section hide and show controls do not appear on the printed page.
- When the teacher hides every category, the report shows a notice that all categories are hidden.
- When Print report is chosen with any section hidden, a warning appears; the teacher can continue to print or cancel without printing.
- After the teacher sets hide choices for a class, leaves the report, and later opens the same or another student’s individual report for that class (including after restarting the app), those hide choices are still applied.
- When the teacher uses the control to hide categories with no countable marks in the class, those empty categories leave the report and other categories stay until changed separately.
- Print with all sections still visible matches today’s full report layout and does not show the partial-print warning.

## Edge Cases

- A class with only one category: the teacher can hide it; the report then shows the all-categories-hidden notice (and still may show the Course row and full-course cue as implied by the visible-total rules).
- A hidden category that has no work yet, only a name and weight: it stays off the report until shown again.
- A category with sub-categories and work: hiding the category removes the whole block in one action.
- Hiding every work row under a still-visible category leaves that category header (and any still-visible sub-category headers) on the report unless those headers are hidden too.
- The teacher opens another student’s individual report for the same class: that report uses the same persisted hide set.
- The teacher refreshes or leaves and returns to the same report, or restarts the app: hide choices for that class remain.
- A category gains countable marks after it was bulk-hidden as empty: it stays hidden until the teacher shows it again; bulk-hide does not keep re-running on its own.
- Print with all sections visible does not show the partial-print warning.

## Out of Scope

- Changing how course, category, or work percents are calculated in the gradebook.
- Recalculating the printed Course percent from only visible sections.
- Hiding sections on the class grade table, class data, or student class data pages.
- Removing or archiving categories from the grading structure.
- Automatically hiding unfinished units with no teacher action.
- Changing which note types appear on the individual report.
- Batch-printing every student in a class from one control.
- Syncing hide choices across machines or users.

## Suggested Improvements

None pending. The earlier suggestions were accepted on 3 December 2026 and moved into Functional Requirements.

## Open Questions

None. The previous open questions were answered on 3 December 2026.

## Assumptions

- “Sections” means category, sub-category, and work blocks on the individual report.
- The feature is for the individual report only, including its print output, not for other gradebook pages.
- Hide choices are keyed by class on the local machine, not by student.
- The bulk-hide control targets categories that have no countable marks anywhere in the class (units not started), not “empty for this student only”, so the shared per-class hide set stays coherent across students.
- Stakeholder wording that something “would be good” is treated as a requested outcome for section hiding on the printed individual report, not as a design for how controls are built.

## Revision notes

- **3 December 2026.** Stakeholder answers: hide categories, sub-categories, and individual work; Course percent stays full-course (visual only); persist hide choices across visits; notice when all categories are hidden; print warning only (does not block). All five Suggested Improvements accepted and moved into Functional Requirements as Requested (with Implied print behaviour for the full-course cue). Open Questions cleared. Assumption added that bulk-hide uses class-wide “no countable marks”.
