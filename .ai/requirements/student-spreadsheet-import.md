# Requirements

Source: [GitHub issue 80](https://github.com/EricRobertCampbell/gradebook/issues/80) — “Import csv / excel of students”.

## Objective

A teacher can bring many student records into the local gradebook from a CSV or Excel spreadsheet in one import, choosing which spreadsheet columns map to which student fields, how to handle rows that match existing students, and whether the import is for the global student list or also enrols those students into a specific class.

## Background

The primary user is the teacher using the local desktop gradebook. Student records live on the Students tab of the home screen (`StudentsPanel`). Today the teacher adds one student at a time through a modal that collects first name, last name, preferred name, email, and notes. Each student is a global record (not owned by a school year or class). Enrolment into a class is a separate step on class settings (`ClassSettingsPage`), where the teacher picks from existing students.

Current student fields are:

| Field          | Required when creating | Notes                  |
| -------------- | ---------------------- | ---------------------- |
| First name     | Yes                    | Non-empty after trim   |
| Last name      | Yes                    | Non-empty after trim   |
| Preferred name | No                     | May be empty           |
| Email          | No                     | Empty or a valid email |
| Notes          | No                     | Free text              |

There is already a Database page that imports and exports a full SQLite gradebook file. That replaces the whole database. It is not a student list import, and it does not read CSV or Excel.

Issue 80 asks for spreadsheet import of students with user-selectable column mapping to first name, last name, preferred name, and other student qualities. Stakeholder follow-up: the teacher chooses how matching rows are handled; import is available both for the general student list and for a specific class (with enrolment); and the suggested UX/technical improvements in the first draft are accepted.

## Functional Requirements

1. **Requested.** The teacher can import student records from a CSV file.
2. **Requested.** The teacher can import student records from an Excel workbook (`.xlsx`).
3. **Requested.** Before the import runs, the teacher chooses which spreadsheet column maps to each student field they want to fill.
4. **Requested.** The mapping can target first name, last name, and preferred name.
5. **Requested.** The mapping can target the other student qualities the gradebook already stores for a student (email and notes).
6. **Implied.** First name and last name must be mapped to columns before the import can create or update students, because those fields are required when creating a student by hand.
7. **Implied.** Preferred name, email, and notes may be left unmapped. Unmapped optional fields are treated as empty for each imported row when creating, in the same way as leaving them blank on the add-student form.
8. **Implied.** Each successful import row that creates a student stores the mapped values subject to the same field rules as manual create (trimmed text; required names; email empty or valid).
9. **Implied.** After a successful import, created or updated students appear in the student list without a separate manual create for each one.
10. **Implied.** Spreadsheet columns that the teacher does not map are ignored.
11. **Implied.** The teacher can cancel before the import is applied, leaving existing students and enrolments unchanged.
12. **Implied.** If some rows cannot be imported, the teacher is told which rows failed and why, and rows that are valid still apply (partial success), unless the human decides otherwise in Open Questions.
13. **Requested.** Before the import runs, the teacher chooses what to do when a spreadsheet row matches an existing student: create another student, skip the row, or update the existing student.
14. **Requested.** Before the import runs, when skip or update is selected, the teacher chooses how a row is matched to an existing student (at least: same email; or same first and last name).
15. **Requested.** The teacher can start the import from the general Students area, creating or updating global student records without enrolling them in a class.
16. **Requested.** The teacher can start the import from a specific class’s settings (or equivalent class context) so that successfully imported students are also enrolled in that class.
17. **Implied.** When the import runs in a class context, a student who already exists and is already enrolled in that class is not enrolled twice; skip and update still follow the teacher’s match choice for the student record.
18. **Implied.** When the import runs in a class context and a row creates or updates a student who was not enrolled, that student is enrolled in that class as part of the same import.
19. **Requested.** Before confirm, the teacher sees a short preview of the first few rows as they will be mapped, so a swapped first/last name column can be caught before writing to the database.
20. **Requested.** When the spreadsheet’s header names match a mapping the teacher used before, that mapping is offered again so the teacher does not have to remap every time for the same export format.
21. **Requested.** The product detects a header row automatically from the first row when it looks like labels, and uses those labels in the mapping UI, while still allowing the teacher to treat the first row as data if needed.
22. **Requested.** After import, the teacher sees a summary of how many students were created, updated, skipped, and failed, and can open or filter the students from that import to verify the batch.

## Non-functional Requirements

- Spreadsheet contents and resulting student records stay on the teacher’s machine with the rest of the gradebook. Student names, emails, and notes are local PII and follow the same local-only boundary as manual student entry.
- The teacher can complete the import offline.
- Import must not replace or wipe the existing gradebook the way Database import of a SQLite file does; it only creates, skips, or updates student records from the spreadsheet, and may enrol into one chosen class when started from that class.

## Business Rules

- A student is a global person record. Spreadsheet import always works on those records. Enrolment into a class happens only when the teacher starts the import in that class’s context.
- Student field validation for import matches manual create: first and last name required and non-empty after trim; preferred name, notes, and email optional; email must be empty or valid.
- Match handling is chosen by the teacher for each import: create another student, skip the row, or update the matched student.
- When skip or update is chosen, matching uses the rule the teacher selected for that import (same email, or same first and last name, at minimum).
- Updating a matched student applies the mapped fields from the spreadsheet row to that existing record. Behaviour for unmapped optional fields on update is an Open Question.
- Database SQLite import/export remains a separate whole-gradebook operation and is not this feature.
- One spreadsheet row corresponds to one candidate student. Header or label rows are not student records when the teacher treats them as headers for mapping.
- Class enrolment from this feature adds the imported students to the one class in context. It does not import enrolment lists for other classes from spreadsheet columns.

## Acceptance Criteria

- Given a CSV with columns the teacher can map to first and last name, when the teacher maps those columns and confirms the import, each valid data row is applied according to the chosen match action.
- Given an `.xlsx` file with the same kind of columns, the teacher can map and import in the same way.
- When the teacher maps preferred name, email, and notes as well, created students show those values on the student settings page.
- When preferred name, email, or notes are left unmapped on create, the created students have empty values for those fields.
- When a column is not mapped to any student field, its values do not appear on any student field.
- When first name or last name is not mapped, the import does not apply students until those mappings are provided.
- When a data row has an empty first or last name after mapping and trim, that row does not create or update a student, and the teacher is told that the row failed.
- When the teacher cancels before confirming, no students are created or updated and no enrolments change from that spreadsheet.
- After import, existing students that were not matched or created by the import remain unchanged.
- A saved database copy after import still contains the created or updated students (and any new enrolments from a class-context import).
- When the teacher chooses “create another”, a row that matches an existing student still creates a new student record.
- When the teacher chooses “skip” and a match rule, a row that matches an existing student creates no new student and leaves the existing student unchanged.
- When the teacher chooses “update” and a match rule, a row that matches an existing student updates that student’s mapped fields and does not create a duplicate.
- When the teacher starts import from the Students area, successfully imported students are not enrolled in any class by that import.
- When the teacher starts import from a class context, each successfully created or updated student from the import is enrolled in that class if not already enrolled.
- Before confirm, the teacher can see a preview of the first few mapped rows.
- When the teacher imports a second file with the same header names as a previous import, the previous column mapping is offered again.
- When the first row looks like labels, those labels appear in the mapping UI; the teacher can instead treat the first row as data.
- After import, the teacher sees counts for created, updated, skipped, and failed rows, and can open or filter the students from that import.

## Edge Cases

- Spreadsheet with only a header row and no data rows: no students created or updated; the teacher is told nothing was imported.
- Spreadsheet with extra columns beyond student fields: ignored unless mapped.
- Empty cells in optional mapped columns on create: stored as empty optional fields.
- Duplicate names or emails within the same spreadsheet: later rows follow the same match action against students already in the gradebook, including ones created earlier in the same import.
- Invalid email in a mapped email column: that row fails validation and does not create or update a student; other valid rows still import if partial success is kept.
- Match by email when email is unmapped or empty on the row: that row cannot match by email; behaviour is an Open Question (fail the row vs fall back).
- Multi-sheet Excel workbook: which sheet is used is an Open Question; until decided, assume the first sheet unless the teacher can choose.
- Very large files: no size target is requested; if import is slow or fails, that is an Open Question for planning limits.
- CSV encoding and delimiter variants (UTF-8 vs other, comma vs semicolon): Open Question if anything beyond common UTF-8 comma-separated files must work.
- Class-context import when the matched student is already enrolled: enrolment unchanged; student record still follows create/skip/update as chosen (create would add a new student who then needs enrolment rules—Open Question if “create another” in class context should enrol only the new record).

## Out of Scope

- Importing parents, parent–student links, grades, assessments, or class structure from the spreadsheet.
- Importing enrolment into classes other than the single class in context when the teacher starts from that class.
- Replacing the whole gradebook (existing Database SQLite import).
- Exporting students to CSV or Excel (not requested).
- Importing from Google Sheets, SIS APIs, or formats other than CSV and `.xlsx`.
- Matching or merging against external student IDs (no such field exists on students today).
- Changing the manual one-at-a-time add-student flow, except that imported students use the same stored fields.

## Suggested Improvements

None remaining. All items from the first draft were accepted and moved into Functional Requirements (match options and match rules; general vs class-context import with enrolment; mapped-row preview; remembered mapping; header detection; post-import summary).

## Open Questions

1. **Medium.** For `.xlsx` files with multiple sheets, must the teacher pick a sheet, or is the first sheet enough for v1?
2. **Medium.** Must every valid row commit even when some rows fail (partial success), or should a validation failure block the whole import until the file is fixed?
3. **Medium.** On update, should unmapped optional fields leave the existing values unchanged, or clear them?
4. **Medium.** When the match rule is “same email” but the row has no usable email, should the row fail, be treated as no match (create under “update”/“skip”), or allow a fallback match rule?
5. **Low.** Which CSV dialects are in scope beyond UTF-8 with a header row and comma separators (semicolon, tab, BOM, non-UTF-8)?
6. **Low.** Is `.xls` (legacy Excel) required, or only `.xlsx` as stated in the issue?

## Assumptions

- “Other student qualities” means the remaining student fields already in the product: email and notes. No new student attributes are required for this issue.
- Preferred name is one of the explicitly named mapping targets; it stays optional and may be empty.
- The teacher’s match action (create another / skip / update) and match rule (email / first+last name) are selected per import run, not fixed globally forever.
- Class-context import enrols into that one class only; general Students import does not enrol.
- The existing Database SQLite import is unrelated and stays as it is.
- Stakeholder wording “csv or xlsx” means CSV text files and modern Excel workbooks; legacy `.xls` is not assumed unless requested.
- Partial success remains the working assumption until Open Question 2 is answered.

## Revision history

- **2026-12-03.** Stakeholder answers: match handling is user-selectable (create another / skip / update); import is available both generally and into a specific class; all suggested improvements accepted and moved into Functional Requirements. Resolved former High open questions on match policy and enrolment scope. Added related acceptance criteria, business rules, and new Medium open questions on update of unmapped fields and email-match edge cases.
`)