# Requirements

Source: [GitHub issue 47](https://github.com/EricRobertCampbell/gradebook/issues/47) — “Individual student report - "Print" has interactive ui components”.

## Objective

When a teacher prints an individual student report, the printed page shows only the report content that identifies the student and their marks. Interactive chrome, screen-only labels, loading text, and error messages do not appear on the printed page. Paper and PDF copies stay identifiable by student and class.

## Background

The teacher uses a local desktop gradebook. The individual report at `#/<student-id>/<class-id>/individualreport` shows one student’s results for one class: student name, class and school year, and the assessment table (weights, scores, maximums, percents).

On screen the page also offers:

- An “Individual report” eyebrow above the student name
- A **Print report** button that calls `window.print()`
- A link to the student’s class data chart page (graph icon)
- Back links to the class and to the student
- Loading and error messages when the report has not loaded successfully
- The global app bar (product title and Database operations gear)
- In development, a development-mode banner

Printing uses the browser or Electron print dialog from that page. Global print styles in `App.css` already try to hide `.app-bar`, `.dev-banner`, and any element with the `no-print` class. The report actions and back links are marked `no-print`.

## Root Cause

Reproduced from the current source and the issue screenshot (Print report control and graph icon still visible above the report table).

1. `StudentClassReportPage` wraps the graph link and **Print report** button in `className="individual-report-actions no-print"`.
2. `App.css` defines `@media print { .no-print { display: none; } }` so those controls should disappear when printing.
3. `StudentClassReportPage.css` defines `.individual-report-actions { display: flex; }` outside any print media query. That stylesheet is loaded after `App.css` when the report page mounts.
4. In print media both rules apply to the same element and have equal specificity (one class each). The later `display: flex` rule wins, so the actions stay visible on the printed page.

The app bar is not affected the same way: its screen `display: flex` and print `display: none` both live in `App.css`, and the print rule comes later in that file. Back links use `no-print` and have no competing `display` rule, so they hide as intended.

## Functional Requirements

1. **Requested.** When the teacher prints the individual report, the **Print report** control does not appear on the printed page.
2. **Implied.** When the teacher prints the individual report, other on-page controls that only exist to navigate or operate the app (graph / student-class-data link, back links) do not appear on the printed page.
3. **Implied.** When the teacher prints the individual report, global chrome that is not part of the report (app bar, development banner when present) does not appear on the printed page.
4. **Requested.** When the teacher prints the individual report, the “Individual report” eyebrow does not appear on the printed page.
5. **Requested.** When the teacher prints the individual report, loading text and error messages do not appear on the printed page.
6. **Implied.** The printed page still includes the student name, class and school year labelling, and the assessment table with its scores and percents.
7. **Implied.** On screen, before printing, the teacher can still use Print report, the graph link, back links, and the app bar, and can still see the eyebrow, loading text, and errors as today.
8. **Requested.** A printed or PDF copy of the individual report stays identifiable by student and class after on-screen chrome and the eyebrow are gone (for example via the document title used by the print dialog).
9. **Requested.** A regression check confirms that print styles hide the report action chrome under print media, so an equal-specificity layout `display` rule cannot bring those controls back unnoticed.
10. **Requested.** Shared print-hide conventions used for this report stay stronger than ordinary layout `display` rules, and any other teacher-facing page that already calls `window.print()` is checked against those conventions as part of this change.

## Non-functional Requirements

- Print behaviour works in the packaged Electron app and in the development browser fallback, because both use the same renderer print styles and `window.print()`.
- Hiding print-only chrome does not change mark calculation or stored data.

## Business Rules

- The individual report’s printable content is the student/class identity and the grade table for that enrolment.
- The “Individual report” eyebrow, loading text, and error messages are for the teacher’s screen session, not for paper or PDF output.
- Controls that start printing, open other pages, or manage the app are for the teacher’s screen session, not for the paper or PDF output.

## Acceptance Criteria

- Given an individual report with a loaded student row, when the teacher prints (or opens print preview), the **Print report** button is not visible on the printed page.
- In that same print output, the graph / student-class-data control is not visible.
- In that same print output, the back links to class and student are not visible.
- In that same print output, the app bar (and development banner, when the build shows it) is not visible.
- In that same print output, the “Individual report” eyebrow is not visible.
- In that same print output, loading text and error messages are not visible.
- In that same print output, the student name, class and school year labelling, and the assessment table remain visible with the same marks and percents as on screen.
- In that same print output, the student and class remain identifiable without relying on the eyebrow or on-screen chrome (for example via the document title).
- On screen, with print preview closed, Print report, the graph link, back links, the app bar, the eyebrow, and loading or error messages remain available and usable as today.
- A regression check fails if the report action chrome is still shown under print media.
- If another teacher-facing page already uses `window.print()`, its interactive chrome is either already hidden under print media or is brought in line with the shared print-hide conventions in this change.

## Edge Cases

- Printing while the report is still loading: loading text does not appear on the printed page.
- Printing while the report shows an error (missing enrolment, failed load, and similar): the error message does not appear on the printed page; interactive recovery controls, if any, also do not print.
- A report that has no student row (not enrolled / not found): print chrome that is not shown on screen stays absent; any `no-print` controls that are on screen still must not print; eyebrow, loading, and error text still must not print.
- Very long tables that paginate: hiding chrome must not clip or omit table rows that belong on later printed pages.
- Student or class names that are long or contain special characters: the printed copy remains identifiable; truncation in a document title is acceptable if the student and class are still recognisable.

## Out of Scope

- Changing the on-screen layout of the individual report except as needed so print hiding and document identification work.
- A separate “print layout” page or PDF export pipeline.
- Printing a whole class’s reports in one action.
- Changing which grade fields, notes, or status codes appear in the report table (covered by other issues).
- Print styling of colours, page size, margins, or decorative headers/footers beyond hiding non-report chrome and making the copy identifiable by student and class.
- Adding `window.print()` to pages that do not already print.

## Suggested Improvements

None currently. The previous technical and user-experience suggestions were accepted on 3 Dec 2026 and moved into Functional Requirements.

## Open Questions

None. Resolved on 3 Dec 2026: hide the “Individual report” eyebrow when printing; also hide loading text and error messages when printing.

## Assumptions

- “Printed report” means the output of the existing **Print report** control (`window.print()` / system print preview), including saving as PDF from that dialog.
- The issue screenshot shows the failing print (or print preview) output: Print report and the graph control remain visible above the table.
- App bar and development banner are already intended to be non-printing; keeping that behaviour is part of the implied fix surface, not a new product ask.
- No change to IPC, database, or mark maths is required for this issue.
- Making the printed copy identifiable by student and class may use the document title (or equivalent print metadata) without requiring a custom PDF engine.

## Change log

- **3 Dec 2026.** Stakeholder decided to hide loading text, error messages, and the “Individual report” eyebrow on print. Accepted all three suggested improvements (print-media regression check, identifiable printed document title / metadata, audit of existing `window.print()` pages against stronger shared print-hide conventions) and moved them into Functional Requirements. Cleared Open Questions and Suggested Improvements accordingly.
