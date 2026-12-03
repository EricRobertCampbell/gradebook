# Checklist — individual-report-print-ui

## Renderer

- [x] Add `no-print` to the report eyebrow, loading text, and a local wrapper around `ErrorDisplay` on `StudentClassReportPage` (do not change `ErrorDisplay.tsx` itself)
- [x] In `StudentClassReportPage.css` `@media print`, hide `.individual-report-actions` with `display: none`
- [x] In `App.css` `@media print`, harden `.no-print` as `body .no-print { display: none; }` (no `!important`)
- [x] Add `individual-report-document-title` helper and set / restore `document.title` on the report page

## Verification

- [x] Add document-title unit tests
- [x] Add print-style regression test that fails if actions can show under print again
- [x] Confirm repo-wide that only the individual report calls `window.print()`
- [x] Run `npm run check`
- [x] Note manual print-preview result or that the environment could not run it
