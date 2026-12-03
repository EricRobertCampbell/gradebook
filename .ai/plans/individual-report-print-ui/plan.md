# Plan

Status: Done

Reviewed on 2026-12-03. Approved on 2026-12-03 by `/runthrough-feature` (non-blocking plan review). Implemented on 2026-12-03. Revised 2026-12-03: print-hide uses `body .no-print` instead of `!important`.

Requirements: [individual-report-print-ui](../../requirements/individual-report-print-ui.md).

## Objective

When a teacher prints the individual student report, only student/class identity and the grade table appear. Interactive chrome, the “Individual report” eyebrow, loading text, and errors stay off the printed page. The copy remains identifiable by student and class. Shared print-hide rules stay stronger than ordinary layout `display` rules, with a regression check so this cascade bug cannot return unnoticed.

## Scope

- Fix print visibility of report actions (Print report, graph link) caused by the CSS cascade.
- Hide eyebrow, loading text, error display, back links, and global chrome on print (back links / app bar already intended; keep them correct).
- Set a document title from student and class (and school year when available) while the report page is mounted; restore on leave.
- Harden shared `.no-print` print rules in `App.css`.
- Confirm no other `window.print()` callers exist; document that audit in decisions.
- Node Vitest coverage for document-title helper and for print-style regression (cascade / CSS contract).
- Stay on the existing requirements branch / PR for delivery under `/runthrough-feature`.

## Out of scope

- Separate print layout route or PDF export engine.
- Whole-class batch printing.
- Changing table fields, notes, or mark presentation.
- Print colours, page size, margins, or decorative headers beyond chrome hiding and document identity.
- Adding print to other pages.
- jsdom / Playwright print-preview CI.

## Architectural approach

Keep printing as `window.print()` in the renderer. Fix visibility entirely with CSS and markup classes; strengthen the shared utility so layout `display` on the same element cannot override it. Add a small pure helper for the document title string and a `useEffect` on the report page to apply and restore `document.title`. No IPC or database work.

See [decisions.md](decisions.md).

## Affected systems

- Renderer: individual report page and global / page print CSS.
- Tests: new colocated pure helper test(s).

## Affected files and modules

- `src/renderer/App.css` — harden `@media print` `.no-print`
- `src/renderer/StudentClassReportPage.tsx` — `no-print` on eyebrow, loading, error wrapper; document title effect
- `src/renderer/StudentClassReportPage.css` — explicit print hide for `.individual-report-actions` (same file as `display: flex`)
- `src/renderer/individual-report-document-title.ts` (new) — pure title builder
- `src/renderer/individual-report-document-title.test.ts` (new)
- `src/renderer/individual-report-print-styles.test.ts` (new) — regression check for print hide vs layout display
- `.ai/requirements/individual-report-print-ui.md` — already on branch
- Plan artefacts under `.ai/plans/individual-report-print-ui/`

## Data changes

None.

## IPC / contract changes

None.

## Renderer changes

1. Mark non-print content on the report page: eyebrow, loading paragraph, and a `no-print` wrapper around `ErrorDisplay` (actions and back links already marked).
2. In `StudentClassReportPage.css` `@media print`, set `.individual-report-actions { display: none; }` so the page’s own flex rule cannot win even before shared hardening.
3. In `App.css` `@media print`, use `body .no-print { display: none; }` so shared print-hide beats later single-class layout `display` rules without `!important`.
4. Build document title via pure helper from whichever of student display name, class display name, and school year name are available (omit missing segments; never emit the word “undefined”). Wrap only this page’s `ErrorDisplay` in a `no-print` element — do not change `ErrorDisplay.tsx` globally. `useEffect` assigns `document.title` and restores the previous title on cleanup / dependency change.

## Main-process and database changes

None.

## Testing strategy

- Unit-test the document title helper (name formats, missing pieces).
- Regression test that encodes the failing cascade (actions + `no-print` under print) against the intended rule set / CSS contracts so removing the fix fails the test.
- Run `npm run check` before claiming done.
- Manual print preview when the app can be run; note in `verification.md` if the environment cannot show Electron print UI.

## Migration and backwards compatibility

No data migration. Existing saved gradebooks unchanged. Screen UI behaviour unchanged aside from document title while on the report route.

## Security considerations

Document title may include student and class names in the window title and print job name — same PII already shown on screen and intended on the printed report. No new IPC or file exposure.

## Deployment considerations

Renderer-only change; ships with the next packaged build. No migration step.

## Relevant architecture docs and ADRs

- `README.md` Architecture (renderer isolation; no change to the boundary).
- No ADR required; print CSS and document title are local UI details. Record durable choices in [decisions.md](decisions.md).

## Open questions

None for implementation. Requirements open questions were resolved (hide eyebrow, loading, and errors).

## Assumptions

- Hardening `.no-print` with `body .no-print` (higher specificity, no `!important`) in the shared print block is the accepted convention for this desktop app.
- Document title is a sufficient “identifiable copy” mechanism for the print / Save-as-PDF dialog.
- Continuing on branch `cursor/individual-report-print-ui-a7e7` / PR #78 is preferable to opening a second implementation branch for the same issue.
