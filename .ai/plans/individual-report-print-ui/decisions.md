# Decisions — individual-report-print-ui

## decision — Shared `.no-print` uses higher specificity, not `!important`

- **Choice:** In `App.css` `@media print`, `body .no-print { display: none; }` (grouped with app bar / banner hides). Page CSS still hides `.individual-report-actions` under print.
- **Alternatives:** `!important` on `.no-print`; only a page-local fix; a dedicated print stylesheet.
- **Why:** Stakeholder rejected `!important` (2026-12-03). `body .no-print` beats a later single-class layout `display` rule on specificity, which is enough for the shared convention.

## decision — Do not use `!important` for print hiding

- **Choice:** No `!important` in the print-hide rules for this change.
- **Why:** Explicit stakeholder direction after the first implementation.

## decision — Document identity via `document.title`

- **Choice:** Pure helper builds a title from student display name, class display name, and school year name; the report page sets and restores `document.title`.
- **Alternatives:** Visible print-only heading; PDF library; relying on on-page name alone after eyebrow is hidden.
- **Why:** Requirements allow document title / print metadata. No other page sets the title today, so restore-on-unmount is safe. Avoids a PDF pipeline (out of scope).

## decision — Node CSS/cascade contract test, not browser print preview in CI

- **Choice:** Vitest (node) regression that encodes the cascade contract and/or CSS source expectations.
- **Alternatives:** Add jsdom/Playwright for computed print styles; manual-only verification.
- **Why:** `vitest.config.ts` is node-only; adding a browser test stack is out of proportion. The original bug is a cascade specificity/order miss that a contract test can catch.

## decision — Deliver on the existing requirements branch

- **Choice:** Continue on `cursor/individual-report-print-ui-a7e7` (PR #78) for plan + implementation.
- **Alternatives:** New `cursor/iss-47-individual-report-print-ui-a7e7` from `main` and close or stack the docs PR.
- **Why:** `/runthrough-feature` already owns this branch with the requirements file; one PR keeps review coherent. Cloud agent branch suffix `-a7e7` is preserved.

## assumption — Audit of other print pages is a no-op beyond confirmation

- **Choice:** Treat “audit other `window.print()` pages” as satisfied when a repo search shows only `StudentClassReportPage`, and harden shared CSS for future callers.
- **Why:** Requirements ask to check existing callers; there are none besides this page.

## decision — Plan-review title and error-wrapper clarifications

- **Choice:** Title helper joins only defined segments; `no-print` wraps `ErrorDisplay` on this page only.
- **Why:** Plan review Important Issues; keeps identity useful on partial loads and avoids changing every error surface.
