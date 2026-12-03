# Plan — student spreadsheet import

Status: Done

Approved on 2026-12-03 by `/runthrough-feature` after plan review revisions. Implemented and verified the same day (`npm run check` passed).

Requirements: `.ai/requirements/student-spreadsheet-import.md`  
Decisions: `decisions.md`  
Issue: #80

## Objective

Let a teacher import students from a CSV or `.xlsx` file with column mapping, selectable match handling (create / skip / update), preview and summary, remembered mappings, and entry from either the global Students list or a class (enroling into that class).

## Scope

- CSV (UTF-8, comma, BOM tolerated) and `.xlsx` (first sheet).
- Map columns to first name, last name, preferred name, email, notes.
- Match action: create another / skip / update; match rule for skip/update: same email, or same first+last name.
- Preview, header detection with override, remember mapping by header fingerprint, post-import summary + filter by imported ids.
- Entry: `StudentsPanel` (no enrolment) and `ClassSettingsPage` (enrol into that class).
- Main-process parse/apply; Electron file dialog + browser file-input dual path; development HTTP parity.

## Out of scope

- Parents, grades, assessments, multi-class enrolment from the file.
- Whole-database SQLite replace (existing Database page).
- Export to CSV/XLSX; Google Sheets; SIS APIs; legacy `.xls`.
- External student IDs; changing manual single-student create beyond shared field rules.

## Architectural approach

1. Add main-process module(s) that:
   - Parse spreadsheet bytes into a grid (columns + rows).
   - Detect/override header row; build column labels.
   - Look up remembered mapping by header fingerprint in `app_metadata`.
   - Apply mapped rows with validation (`studentFieldsSchema` rules), match action/rule, optional class enrolment via existing enrolment helpers.
   - Persist mapping after successful apply when headers were used.
2. Expose `studentImport:preview` and `studentImport:apply` through shared Zod contracts → preload → main handlers → renderer wrappers, and matching development HTTP routes for WSL.
3. Electron: optional dialog helper to choose `.csv`/`.xlsx` and read bytes in main when preload is present; browser/WSL: `<input type="file" accept=".csv,.xlsx">` then POST/IPC bytes.
4. Renderer: a multi-step import modal (file → mapping + match options → preview → confirm → summary) opened from Students and from class settings (with class lookup baked into apply).

No schema migration. No generic SQL. Renderer never opens SQLite or Node fs paths.

## Affected systems

- Shared IPC contracts and preload API
- Main process database helpers, dialogs, IPC registration, development API
- Renderer Students panel, class settings, new import UI components
- Dependencies: `csv-parse`, `exceljs`
- README product/architecture note for student import

## Affected files and modules

| Area | Files (expected) |
| --- | --- |
| Shared | `src/shared/ipc.ts`, `src/shared/preload-api.ts`, `src/shared/development-api.ts`, possibly `src/shared/constants.ts` for metadata key |
| Main | `src/main/database/student-import.ts` (parse + apply), `student-import-mapping.ts` or same file for metadata, `dialogs.ts`, `main.ts`, `development-api.ts` (+ vite plugin path if required) |
| Preload | `src/preload/preload.ts` |
| Renderer | `StudentsPanel.tsx`, `ClassSettingsPage.tsx`, new `StudentImportModal` (+ CSS), thin `student-import.ts` wrapper |
| Tests | `student-import.test.ts` (and mapping helpers), development-api coverage as needed |
| Docs | `README.md` short note; this plan directory |

## Data changes

- No Drizzle schema change.
- `app_metadata` gains a JSON value for remembered mappings (key constant, e.g. `student_import_column_mappings`).

## IPC / contract changes

- File bytes on **Electron IPC** use a Zod-validated `contents: number[]` of integers 0–255 (structured-clone safe, explicit). Reject arrays longer than 5_000_000 elements (~5 MiB) at parse time.
- **Development HTTP** accepts raw `application/octet-stream` (or a dedicated spreadsheet content type) body, converts to `number[]` / `Uint8Array` at the handler edge, then calls the same preview/apply functions.
- `studentImportPreview` input: `{ contents: number[], fileName: string }` → output: columns, `headerDetected`, sample rows (capped, e.g. 5), `rememberedMapping` optional; throw/return a clear error if unreadable or wrong type.
- `studentImportApply` input: contents + fileName + `columnMapping` + `firstRowIsHeader` + `matchAction` + `matchRule` (required when action is skip or update) + optional `classEnrolment` (`schoolYearName`, `internalName`) → output: `{ created, updated, skipped, failed: [{ rowNumber, message }], studentIds: number[] }`.
- Validate all inputs with Zod; parse outputs on the way back.

## Renderer changes

- **StudentsPanel:** “Import students” control opens the modal without class enrolment; after success, refresh list and offer “Show imported” using returned ids.
- **ClassSettingsPage:** “Import into this class” opens the same modal with class context; refresh enrolled list after success.
- **StudentImportModal:** steps for file pick, mapping selects (one per student field), match action + match rule (rule visible when skip/update), header toggle, preview table, confirm, summary with failure list.
- File acquisition: renderer `<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">` in both Electron and WSL/browser. Bytes go to main via preload IPC or development HTTP. **No** `dialog.showOpenDialog` for this feature in v1 (intentional; see `decisions.md`).
- Class-context success: refresh the enrolled-student list on `ClassSettingsPage` (optionally emphasise newly enrolled ids). Do not depend on the StudentsPanel “Show imported” filter there.

## Main-process and database changes

- `parseStudentSpreadsheet(contents, fileName)` → grid + format detection by extension/MIME-ish from fileName.
- `previewStudentImport` / `applyStudentImport` orchestration.
- Match helpers: find candidates by email (case-insensitive trim) or by first+last (case-insensitive trim); ambiguous → fail row.
- **Skip + no match:** create a new student (skip only applies when a match exists).
- **Update + no match:** create a new student.
- **Update + match:** set every mapped field from the row (including clearing preferred name / email / notes when the mapped cell is empty). Leave unmapped optional fields unchanged. First and last name are always mapped for a valid apply.
- **Create another:** always insert; never match.
- Create path: unmapped optionals → `""`.
- Class context: after a row results in a student id to enrol (created or updated, including create-another), call `addStudentToClass`; treat “already enrolled” as enrolment success. Skipped matches are not enrolled again (already present as students; if they were not enrolled, **enrol skipped matches too** so a class list import still attaches existing students — see `decisions.md`).
- Save mapping fingerprint → column field map after apply with headers.

## Testing strategy

- Unit/DB tests with in-memory SQLite: CSV and XLSX fixtures (tiny buffers), header detection, mapping, create/skip/update for both match rules, ambiguous match failure, invalid email row with partial success, class enrolment, remembered mapping round-trip, empty file / header-only file.
- Shared/IPC schema tests if patterns exist for new contracts.
- Development API handler smoke if other features do the same.
- No React mount tests.

## Migration and backwards compatibility

- Additive IPC and UI only; existing student data unchanged until an import runs.
- Older clients without the channels simply lack the buttons — single app binary, so N/A for mixed versions on one machine.

## Security considerations

- Validate IPC payloads with Zod; cap preview row count; reject non-csv/xlsx by extension and parse failure.
- Do not trust renderer-supplied filesystem paths.
- Do not log spreadsheet PII.
- Dev HTTP remains loopback + unpackaged only.
- Import must not replace the database file.

## Observability and analytics

None beyond user-visible summary counts.

## Deployment considerations

- New npm dependencies; ensure Electron main bundle externalises or packs them correctly with Forge/Vite (follow how `better-sqlite3` / other main deps are handled).
- No migration step for users.

## Relevant architecture docs and ADRs

- Root `README.md` (Architecture, Databases, IPC).
- `.agents/skills/code-review/references/conventions.md`.
- No ADR directory content required for this feature.

## Open questions

None remaining for implementation; resolved in `decisions.md`. Product may later want sheet picker or stricter CSV dialects.

## Assumptions

See `decisions.md`. Working assumptions: first sheet only; partial success; UTF-8 CSV; no `.xls`; unmapped update fields preserved; empty email ⇒ no email match.
