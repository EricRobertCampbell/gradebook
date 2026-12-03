# Checklist — student spreadsheet import

## Dependencies

- [ ] Add `csv-parse` and `exceljs` dependencies and confirm main-process bundling/tests can import them

## Shared contracts

- [ ] Add preview/apply Zod schemas, channel names, and `ipcContracts` entries in `src/shared/ipc.ts` (`contents` as `number[]` 0–255 with size cap)
- [ ] Add IPC contract tests for preview/apply input and output schemas
- [ ] Extend `src/shared/preload-api.ts` with student import methods
- [ ] Add development API path constants for preview/apply
- [ ] Add `app_metadata` key constant for remembered mappings

## Main process / database

- [ ] Implement spreadsheet parse (CSV + first-sheet XLSX) with header detection helper
- [ ] Implement remembered mapping load/save via `app_metadata`
- [ ] Implement apply orchestration: validate rows, match create/skip/update, optional class enrolment, summary + studentIds
- [ ] Register IPC handlers in `main.ts`
- [ ] Wire development HTTP preview/apply to the same functions
- [ ] Ensure ambiguous matches and validation failures become per-row errors (partial success)

## Preload / renderer bridge

- [ ] Expose import preview/apply on `window.gradebook` in preload
- [ ] Add renderer wrapper with development HTTP fallback (bytes as in database import)

## Renderer

- [ ] Build `StudentImportModal` (file → map + match options → preview → confirm → summary) using `<input type="file">`
- [ ] Add import entry on `StudentsPanel` (no class enrolment) + “Show imported” filter
- [ ] Add import entry on `ClassSettingsPage` (class enrolment context); refresh enrolled list after success
- [ ] Colocate CSS; British English copy; follow conventions

## Documentation

- [ ] Note student spreadsheet import in `README.md` (brief, accurate)

## Verification

- [ ] Tests for parse, header detection, match actions/rules, enrolment, mapping memory, partial failure
- [ ] `npm run test` for the new suite
- [ ] `npm run check` (typecheck, lint, test) before Done
