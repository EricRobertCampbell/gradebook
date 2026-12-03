# Code review — individual-report-print-ui

## Reviews run

- general-review
- frontend-review
- testing-review

## Reviews skipped

- backend-review — no `src/main`, `src/preload`, or `drizzle` changes
- ipc-review — no IPC or Zod contract changes
- security-review — no new IPC, import/export, or process-isolation surface; document title repeats names already shown on the report (accepted requirement)

## Architecture guidance

Root `README.md` Architecture only. No contradiction. No ADR.

## Findings

### 1. Hand-rolled CSS cascade parser was fragile

- **Severity:** Medium
- **Location:** `src/renderer/individual-report-print-styles.test.ts` (pre-triage version)
- **Problem:** A large ad-hoc CSS parser duplicated cascade logic and could false-fail on harmless formatting.
- **Impact:** Maintainability risk for the regression check that guards the original bug.
- **Recommendation:** Prefer tight source contracts on `App.css`, page print CSS, and `no-print` markup.
- **Status:** Addressed in the same runthrough by simplifying the test file.

## Suggestions

### 2. Optional product prefix on document title

- **Severity:** Low
- **Location:** `individual-report-document-title.ts`
- **Problem:** Title is only student · class · year, with no product name.
- **Impact:** Minor OS taskbar clarity when several apps are open.
- **Recommendation:** Defer unless product wants a `Local Gradebook — …` prefix.

## Summary

- Findings by severity: Medium (1), Low suggestion (2)
- Blocking: none remaining after addressing #1
- Optional suggestions: #2
