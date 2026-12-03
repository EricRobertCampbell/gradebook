# Verification — student spreadsheet import

## Commands

```bash
npm run check
```

Result (2026-12-03): typecheck, lint, and 219 Vitest tests passed after review fixes, including `src/main/database/student-import.test.ts` (13 cases) and student-import IPC contract tests.

## Behaviour covered by tests

- CSV preview with header detection and create apply
- XLSX first-sheet import
- Skip / update / create-when-unmatched
- Ambiguous match and invalid email with partial success
- Class enrolment for skipped and created rows; remembered mapping round-trip
- IPC schemas for preview/apply and matchRule requirement

## Not verified in this environment

- Electron GUI file picker / modal interaction (no headed app run)
- WSL browser development API path end-to-end in a browser
