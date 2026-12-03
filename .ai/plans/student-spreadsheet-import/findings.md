# Findings — student spreadsheet import

Requirements: `.ai/requirements/student-spreadsheet-import.md` (issue #80).

## Current student model

- Table `students`: `id`, `firstName`, `lastName`, `preferredName`, `notes`, `email` — all NOT NULL text; email may be `""`.
- No unique index on name or email; duplicates are allowed at the database layer.
- Zod create/update: `studentFieldsSchema` in `src/shared/ipc.ts` — first/last required after trim; preferred/notes trimmed; email via `optionalEmailSchema`.
- Empty `preferredName` is stored as `""`; `personDisplayName` falls back to first name at display time only.
- CRUD: `src/main/database/students.ts` ↔ IPC `student:list|get|create|update|delete` ↔ `window.gradebook.students` ↔ `src/renderer/students.ts`.
- UI create: `StudentsPanel` modal + `StudentDetailsFields`. Edit/delete: `StudentSettingsPage`.

## Enrolment

- `class_students` many-to-many; IPC `class:addStudent` / `class:removeStudent` / `class:listStudents`.
- Input: `schoolYearName` + `internalName` + `studentId` (`classStudentInputSchema`).
- `addStudentToClass` errors if already enrolled (unique PK).
- Class UI: `ClassSettingsPage` lists enrolled students and adds one at a time from the global list.

## Existing file import (not this feature)

- Whole-gradebook SQLite replace: `transfer.ts`, `DatabasePage`, `database:import` / `database:export`.
- Electron: main opens `dialog.showOpenDialog` (`dialogs.ts`); renderer never passes a path.
- WSL/browser: hidden `<input type="file">` → bytes → `POST /api/database/import`.
- Typed confirm `"replace"` before wipe — student spreadsheet import must not use that semantics.

## Gaps

- No CSV/XLSX libraries in `package.json`.
- No multi-step wizard UI; only single-step `Modal` / `ConfirmDeleteModal`.
- `app_metadata` exists (`key`/`value`) and today only stores `database_status`. Suitable for remembered column mappings without a schema migration if values are JSON strings.
- Development HTTP API covers student CRUD and enrolment; no spreadsheet endpoints yet. Unpackaged loopback (`8787`) is the WSL fallback path.

## Process boundary

- Renderer must not touch Node fs or SQLite. Spreadsheet bytes or a main-owned file dialog must cross IPC/HTTP with Zod validation.
- Parsing and match/create/update/enrol orchestration belong in the main process (one code path for Electron and development API).
- Student PII in spreadsheets stays local; do not log row contents.

## Tests

- Vitest node environment; `*.test.ts` beside modules; in-memory/temp SQLite via `bootstrapDatabase`.
- No React component tests; favour pure parse/match helpers and database orchestration tests.
- Examples: `students.test.ts`, `enrolments.test.ts`, `transfer.test.ts`, `development-api.test.ts`.

## Reuse

- Reuse `createStudent` / `updateStudent` / `addStudentToClass` rather than raw inserts where practical (or call the same validation).
- Mirror DatabasePage’s Electron-dialog vs file-input dual path for choosing the spreadsheet.
- Field labels/targets align with `StudentDetailsFields`.

## Potential problems

- Match-by-email with empty/unmapped email: requirements leave this open — plan must decide.
- Multiple students matching the same rule (two with same name): need a deterministic rule (e.g. lowest id, or fail the row).
- Intra-file duplicates interacting with create/skip/update across earlier rows in the same batch.
- Excel multi-sheet and CSV dialect variance.
- Bundle size if a heavy spreadsheet library were pulled into the renderer — keep libraries main-only.
- Remembered mappings are preferences inside the gradebook DB; a Database SQLite import/export will carry them, which is acceptable.
