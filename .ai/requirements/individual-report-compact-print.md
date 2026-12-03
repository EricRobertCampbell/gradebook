# Requirements

Source: [GitHub issue 50](https://github.com/EricRobertCampbell/gradebook/issues/50) — “Individual student report: make it more compact when printed”.

## Objective

The individual student report is as dense as possible on screen and when printed, while remaining readable. Less empty space around the heading and table lets more of the grade structure fit in view and on each printed sheet, without changing the student, class, or mark content the report shows today.

## Background

The teacher uses a local desktop gradebook. For one enrolled student in one class, the individual report lives at `#/<student-id>/<class-id>/individualreport` (`StudentClassReportPage`). The teacher opens it from the class grade table or from the student’s class list, then uses **Print report**, which calls the browser or Electron print dialog.

The printed page already hides chrome that is only useful on screen: the app bar, development banner, print button, student-class-data link, and back links. What remains is the report heading (student name, optional full name, class and school year) and a table of categories, sub-categories, works, weights, scores, maxima, percents, and a course total. Category notes, work notes, and adjustment details still appear under the relevant names. Student assessment notes do not appear on this report.

On screen and in print today, the table uses a modest body size (`0.86rem`) with cell padding around `0.45rem` by `0.55rem`. The page heading still uses the global large `h1` and `lede` spacing. Existing `@media print` rules for this page adjust borders and preserve row colours; they do not reduce type size or spacing. For a class with many units of work, that leaves large unused regions on screen and on the printed sheet and pushes later rows onto further pages.

## Functional Requirements

1. **Requested.** The individual student report layout is more compact than today on screen and when printed: less empty space between and around the heading and table content.
2. **Requested.** Density is as high as possible while the report stays readable as plain on-screen and printed text. There is no separate page-count target.
3. **Requested.** Compactness comes from tighter heading and table spacing (and related type size where needed for that density). Long note lines under works are not given a separate wrapping or truncation treatment beyond that spacing.
4. **Requested.** The report heading is tightened on screen and in print (smaller title and less space under the class line), not only the table cells.
5. **Requested.** When printing, the teacher can choose a marks-only sheet that omits category notes, work notes, and adjustment detail lines. The default remains include notes.
6. **Requested.** When printing with notes included, print page-break behaviour reduces awkward splits of a category block across sheets once rows are denser.
7. **Implied.** The report still identifies the student and the class (and school year) so the teacher can tell whose report it is.
8. **Implied.** The report still shows the same grading structure and mark fields as today: categories, sub-categories, works, weights, scores, maxima, percents, and the course total, including status presentation for exempt and not-handed-in work.
9. **Implied.** When notes are included (on screen, and when printing with the default include-notes choice), category notes, work notes, and adjustment details that appear on the report today still appear.
10. **Implied.** Navigation and print controls that are already hidden when printing stay hidden when printing.
11. **Implied.** No change to how marks, weights, or percents are calculated or stored.

## Non-functional Requirements

- The report remains readable on screen and as plain printed text on a typical A4 or Letter page from the app’s print dialog.
- The change stays in the local desktop app. Printing still uses the existing print dialog; no remote print or export service is required.
- On-screen use of the rest of the gradebook is unaffected.

## Business Rules

- The individual report is one student’s results for one class. Compact layout does not change which student or class is shown.
- Student assessment notes remain off this report (see student-assessment-notes requirements).
- Percent and weight figures on the report stay the values the gradebook already computes.
- Marks-only print hides category notes, work notes, and adjustment detail lines only. It does not remove structure rows or mark columns.
- Include notes is the default print choice until the teacher selects marks-only.

## Acceptance Criteria

- Given an individual report that today has large unused vertical space in the heading and table, when the teacher opens that report after this change, that empty space is reduced on screen so more rows fit in the viewport than before for the same class structure and window size.
- When the teacher prints that report after this change, empty space is reduced so more rows fit on the first printed page than before for the same class structure and paper size.
- The denser layout stays readable on screen and on a typical printed A4 or Letter page.
- Compactness is achieved through heading and table spacing (and type size as needed for that density), not through a separate treatment of long note-line wrapping or truncation.
- The heading (title and class line spacing) is tighter than today on screen and in print.
- The report still shows the student identity and the class (with school year).
- The table still includes every category, sub-category, and work row for that class, with the same weight, score, maximum, percent, and course total values as before.
- Exempt and not-handed-in rows still appear with their current status presentation.
- On screen, and when printing with the default include-notes choice, category notes, work notes, and adjustment details that show today still show.
- When the teacher chooses marks-only for print, the printed sheet omits category notes, work notes, and adjustment detail lines, and still shows the structure and mark columns.
- When printing with notes included, a category block is less likely to split awkwardly across printed sheets than with today’s print layout.
- Chrome that is already omitted from print (app bar, print button, data link, back links, development banner) remains omitted.
- Marks and course averages in the gradebook are unchanged after viewing or printing the more compact report.

## Edge Cases

- A short report (few works) still displays and prints correctly; compactness must not clip or overlap heading and table content.
- A long report (many categories and works, or long notes under work names) still shows and prints all rows; compactness reduces empty space but does not drop rows. Note text may still wrap as it does from ordinary cell width; it is not specially reflowed or truncated for density.
- A student whose display name differs from their full name still shows both where the report shows both today.
- Exempt scores that are greyed on screen remain distinguishable on screen and on the printed page in the same way as today.
- Viewing or printing with no marks yet (structure only, dashes for empty scores) still produces a compact, complete structure table.
- Marks-only print on a report that has no notes looks the same as include-notes for content, aside from any control that records the choice.
- Switching back from marks-only to include notes restores those note lines on the next print.

## Out of Scope

- Changing which data belongs on the individual report beyond the marks-only print choice (for example adding student assessment notes, or redesigning columns).
- Changing on-screen grade table, class data, or student class data pages.
- PDF export, email, or any delivery outside the local print dialog.
- Changing mark calculation, exemptions, or enrolment rules.
- A user-facing “compact vs comfortable” density setting. Density is fixed at the readable maximum.
- Special wrapping, truncation, or omission of long note lines on screen, beyond the marks-only print choice.

## Suggested Improvements

None. Earlier proposals have been accepted or superseded.

## Open Questions

None.

## Assumptions

- The primary user is the teacher reviewing the report on screen and printing for their own records or to hand to a student or parent from a local printer.
- “As dense as possible while maintaining readability” means planning chooses the tightest heading and table spacing (and type size) that still reads clearly; there is no page-count success metric.
- Stakeholder suggestion to decrease font size and spacing is accepted as the means to that density, within heading and table spacing. Exact sizes are left to planning.
- Suggestion 1 from the first draft (print-only density, leave on-screen size alone) is superseded: both on-screen and print are denser.
- Paper size is whatever the teacher chooses in the print dialog; the app does not need a fixed page size.
- Existing print colour behaviour (row backgrounds and header contrast) can stay unless compactness forces a readability trade-off that planning calls out.
- The marks-only choice is a print-time option. Planning may decide whether it also affects the on-screen preview before print, as long as the default remains include notes and the printed marks-only sheet omits those note lines.

## Changes

- 2026-12-03: Resolved open questions. Both on-screen and print are denser; density is as high as possible while readable, with no page-count target; compactness is heading and table spacing only (not a separate note-line wrap treatment). Accepted suggested improvements 2–4 as **Requested** (tighten heading; marks-only print option; print page-break hints). Superseded suggested improvement 1 (print-only density) because both surfaces are denser. Updated objective, acceptance criteria, edge cases, out of scope, and assumptions. Cleared Suggested Improvements and Open Questions.
