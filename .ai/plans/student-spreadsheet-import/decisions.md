# Decisions — student spreadsheet import

Decisions and assumptions made so planning and `/runthrough-feature` can proceed. Alternatives considered are noted briefly.

## Decision: parse and apply in the main process

**Decision.** Spreadsheet parsing, matching, create/update, enrolment, and mapping memory live in the main process (plus development HTTP handlers that call the same functions). The renderer sends file bytes (or asks main to open a dialog) and receives structured preview/result payloads.

**Why.** One code path for Electron and WSL; keeps `csv-parse` / Excel libraries out of the renderer bundle; matches Database import’s “main owns the file” pattern; IPC stays typed row/option contracts rather than a generic SQL API.

**Alternatives.** Parse in the renderer and call existing `student:create` per row — rejected because match/update/enrol batch logic and remembered mappings would fragment, and XLSX parsing would bloat the renderer.

## Decision: two IPC operations — preview and apply

**Decision.** Add `studentImport:preview` and `studentImport:apply` (plus development HTTP equivalents). Preview returns columns, detected header flag, sample rows, and any remembered mapping. Apply takes bytes again with mapping, match options, header flag, and optional class enrolment target; returns counts, per-row failures, and affected student ids.

**Why.** Keeps the UI multi-step without holding an opaque server-side session across reloads; student lists are small enough to send twice. Avoids path strings from the renderer.

**Alternatives.** Session id with cached parse — more state to invalidate; deferred unless size becomes a problem.

## Decision: libraries — `csv-parse` and `exceljs`

**Decision.** Depend on `csv-parse` (sync API) for CSV and `exceljs` for `.xlsx` reads in the main process only.

**Why.** Explicit, maintained parsers; no need for write/export in this feature. Legacy `.xls` is out of scope.

**Alternatives.** SheetJS `xlsx` community build — workable but licensing/bundle noise; a single mega-parser — unnecessary.

## Decision: open questions from requirements

| Topic | Choice | Label |
| --- | --- | --- |
| Multi-sheet `.xlsx` | Use the first worksheet only in v1 | **Assumption** |
| Partial vs all-or-nothing | Partial success: valid rows apply; failures listed | **Decision** (matches requirements implied default) |
| Unmapped optional fields on update | Leave existing values unchanged | **Decision** (safer; avoids wiping notes/email) |
| Match-by-email with empty email on row | Treat as no match (then create under create/update/skip-when-unmatched behaviour) | **Decision** |
| CSV dialects | UTF-8, comma-separated; tolerate BOM; first-row header detection as specified | **Assumption** |
| Legacy `.xls` | Not supported | **Assumption** (issue says xlsx) |

## Decision: match when several students qualify

**Decision.** If more than one existing student matches the chosen rule, fail that row with a clear reason (ambiguous match). Do not pick arbitrarily.

**Why.** Updating or skipping the wrong person is worse than a manual fix. Create-another does not need a match.

## Decision: remembered mappings in `app_metadata`

**Decision.** Store JSON under a dedicated `app_metadata` key (e.g. `student_import_column_mappings`) keyed by a stable fingerprint of header labels. No schema migration. Save after a successful apply when a header row was used.

**Why.** Table already exists; avoids Drizzle migration for preferences; travels with Database export/import of the gradebook.

**Alternatives.** `sessionStorage` / `localStorage` — does not survive machine restore via gradebook file and is weaker for WSL vs Electron consistency. New table — unnecessary.

## Decision: header detection heuristic

**Decision.** Treat the first row as headers when every non-empty cell is non-numeric text and at least one cell looks like a label (contains a letter). Always allow the teacher to override with an explicit “first row is header / first row is data” control. When treating as headers, use those strings as column labels in the mapping UI.

## Decision: class-context “create another”

**Decision.** When match action is create another, always create a new student and enrol that new student in the class context. Do not enrol a pre-existing namesake.

## Decision: class-context enrolment for skip / update / create

**Decision.** In class context, enrol the student id that the row resolved to whenever the row did not fail: created students, updated students, and skipped matches (existing student unchanged but attached to the class). Failed rows enrol nothing.

**Why.** A class-list spreadsheet import with “skip” is how a teacher attaches an existing cohort without duplicating records.

## Decision: skip / update when there is no match

**Decision.** “Skip” and “update” only change behaviour when a match exists. If there is no match, create a new student (same as a normal create for that row).

## Decision: mapped empty cells on update

**Decision.** When a field is mapped and the cell is empty after trim, update clears that optional field. Unmapped optional fields are left unchanged.

## Decision: renderer file input only (v1)

**Decision.** Use `<input type="file">` in the renderer for both Electron and WSL/browser. Do not add `dialog.showOpenDialog` for student import in v1.

**Why.** Mapping UI needs bytes in the renderer flow anyway; one acquisition path avoids dialog-vs-input divergence. Database SQLite import keeps its main-process dialog.

## Decision: filter after import

**Decision.** Apply result includes ordered `studentIds` for rows that produced a resolvable student (created, updated, or skipped match). StudentsPanel offers “Show imported” using those ids. ClassSettingsPage refreshes enrolments and may emphasise new enrolments; it does not use the StudentsPanel filter. Failed rows omit ids.

## Assumption: file size

Student class lists are assumed small enough (thousands of rows at most) that in-memory parse + double byte transfer is acceptable. No hard size cap in v1 beyond rejecting empty/unreadable files; revisit if needed.
