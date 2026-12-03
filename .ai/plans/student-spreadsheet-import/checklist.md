# Checklist — student spreadsheet import

## Dependencies

- [x] Add `csv-parse` and `exceljs` dependencies and confirm main-process bundling/tests can import them

## Shared contracts

- [x] Add preview/apply Zod schemas, channel names, and `ipcContracts` entries in `src/shared/ipc.ts` (`contents` as `number[]` 0–255 with size cap)
- [x] Add IPC contract tests for preview/apply input and output schemas
- [x] Extend `src/shared/preload-api.ts` with student import methods
- [x] Add development API path constants for preview/apply
- [x] Add `app_metadata` key constant for remembered mappings

## Main process / database

- [x] Implement spreadsheet parse (CSV + first-sheet XLSX) with header detection helper
- [x] Implement remembered mapping load/save via `app_metadata`
- [x] Implement apply orchestration: validate rows, match create/skip/update, optional class enrolment, summary + studentIds
- [x] Register IPC handlers in `main.ts`
- [x] Wire development HTTP preview/apply to the same functions
- [x] Ensure ambiguous matches and validation failures become per-row errors (partial success)

## Preload / renderer bridge

- [x] Expose import preview/apply on `window.gradebook` in preload
- [x] Add renderer wrapper with development HTTP fallback (bytes as in database import)

## Renderer

- [x] Build `StudentImportModal` (file → map + match options → preview → confirm → summary) using `<input type="file">`
- [x] Add import entry on `StudentsPanel` (no class enrolment) + “Show imported” filter
- [x] Add import entry on `ClassSettingsPage` (class enrolment context); refresh enrolled list after success
- [x] Colocate CSS; British English copy; follow conventions

## Documentation

- [x] Note student spreadsheet import in `README.md` (brief, accurate)

## Verification

- [x] Tests for parse, header detection, match actions/rules, enrolment, mapping memory, partial failure
- [x] `npm run test` for the new suite
- [x] `npm run check` (typecheck, lint, test) before Done
