import { Readable } from "node:stream";
import { parse as parseCsv } from "csv-parse/sync";
import { eq } from "drizzle-orm";
import ExcelJS from "exceljs";
import { z } from "zod";
import {
  STUDENT_IMPORT_MAPPING_KEY,
  STUDENT_IMPORT_MAX_ROWS,
  STUDENT_IMPORT_PREVIEW_ROWS,
} from "../../shared/constants";
import {
  studentFieldsSchema,
  studentImportApplyInputSchema,
  studentImportColumnMappingSchema,
  studentImportPreviewInputSchema,
  type ClassLookupInput,
  type Student,
  type StudentFields,
  type StudentImportApplyInput,
  type StudentImportApplyResult,
  type StudentImportColumnMapping,
  type StudentImportMatchRule,
  type StudentImportPreviewInput,
  type StudentImportPreviewResult,
} from "../../shared/ipc";
import { getClass } from "./classes";
import { addStudentToClass } from "./enrolments";
import { appMetadata, classStudents } from "./schema";
import type { GradebookDatabase } from "./status";
import { createStudent, listStudents, updateStudent } from "./students";

const mappingMemorySchema = z.object({
  mappings: z.record(z.string(), studentImportColumnMappingSchema),
});

const HEADER_KEYWORDS = /first|last|name|email|notes|preferred/i;
const MAX_EXCEL_VALUE_DEPTH = 5;

interface SpreadsheetRow {
  sourceRow: number;
  cells: Array<string>;
}

interface SpreadsheetGrid {
  rows: Array<SpreadsheetRow>;
}

interface MappingMemoryFile {
  mappings: Record<string, StudentImportColumnMapping>;
}

interface StudentIndex {
  byName: Map<string, Array<Student>>;
  byEmail: Map<string, Array<Student>>;
}

interface ClassEnrolmentTarget {
  lookup: ClassLookupInput;
  classId: number;
  enrolledStudentIds: Set<number>;
}

interface ImportContext {
  columnMapping: StudentImportColumnMapping;
  matchAction: StudentImportApplyInput["matchAction"];
  matchRule: StudentImportApplyInput["matchRule"];
  index: StudentIndex | null;
  enrolment: ClassEnrolmentTarget | null;
}

interface RowOutcome {
  kind: "created" | "updated" | "skipped";
  studentId: number;
  enrolmentError: string | null;
}

export async function previewStudentImport(
  db: GradebookDatabase,
  input: StudentImportPreviewInput,
): Promise<StudentImportPreviewResult> {
  const parsed = studentImportPreviewInputSchema.parse(input);
  const grid = await readSpreadsheetGrid(parsed.contents, parsed.fileName);
  const cellRows = grid.rows.map((row) => row.cells);
  const headerDetected = detectHeaderRow(cellRows[0]);
  assertRowLimit(grid.rows.length - (headerDetected ? 1 : 0));

  const columns = buildColumns(cellRows, headerDetected);
  const previewRows = cellRows
    .slice(0, STUDENT_IMPORT_PREVIEW_ROWS + (headerDetected ? 1 : 0))
    .map((row) => padRow(row, columns.length));
  const rememberedMapping = headerDetected
    ? await loadRememberedMapping(
        db,
        columns.map((column) => column.label),
      )
    : null;

  return {
    columns,
    headerDetected,
    previewRows,
    rememberedMapping,
  };
}

export async function applyStudentImport(
  db: GradebookDatabase,
  input: StudentImportApplyInput,
): Promise<StudentImportApplyResult> {
  const parsed = studentImportApplyInputSchema.parse(input);
  const enrolment = parsed.classEnrolment
    ? await resolveClassEnrolment(db, parsed.classEnrolment)
    : null;
  const grid = await readSpreadsheetGrid(parsed.contents, parsed.fileName);
  const cellRows = grid.rows.map((row) => row.cells);
  const columns = buildColumns(cellRows, parsed.firstRowIsHeader);
  validateMappingIndexes(parsed.columnMapping, columns.length);

  const dataRows = parsed.firstRowIsHeader ? grid.rows.slice(1) : grid.rows;
  assertRowLimit(dataRows.length);

  const context: ImportContext = {
    columnMapping: parsed.columnMapping,
    matchAction: parsed.matchAction,
    matchRule: parsed.matchRule,
    index: parsed.matchAction === "create" ? null : buildStudentIndex(await listStudents(db)),
    enrolment,
  };
  const result: StudentImportApplyResult = {
    created: 0,
    updated: 0,
    skipped: 0,
    failed: [],
    studentIds: [],
  };

  for (const dataRow of dataRows) {
    try {
      const outcome = await applyImportRow(db, context, padRow(dataRow.cells, columns.length));
      result[outcome.kind] += 1;
      result.studentIds.push(outcome.studentId);

      if (outcome.enrolmentError !== null) {
        result.failed.push({
          rowNumber: dataRow.sourceRow,
          message: `The student was saved but could not be added to the class: ${outcome.enrolmentError} Add them from the class page.`,
        });
      }
    } catch (error) {
      result.failed.push({
        rowNumber: dataRow.sourceRow,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const importedAny = result.created + result.updated + result.skipped > 0;

  if (parsed.firstRowIsHeader && importedAny) {
    await saveRememberedMapping(
      db,
      columns.map((column) => column.label),
      parsed.columnMapping,
    );
  }

  return result;
}

async function resolveClassEnrolment(
  db: GradebookDatabase,
  lookup: ClassLookupInput,
): Promise<ClassEnrolmentTarget> {
  let classId: number;

  try {
    classId = (await getClass(db, lookup)).id;
  } catch {
    throw new Error(
      "That class was not found, so no students were imported. Close this window, open the class again, and retry the import.",
    );
  }

  const enrolled = await db
    .select({ studentId: classStudents.studentId })
    .from(classStudents)
    .where(eq(classStudents.classId, classId));

  return {
    lookup,
    classId,
    enrolledStudentIds: new Set(enrolled.map((row) => row.studentId)),
  };
}

async function applyImportRow(
  db: GradebookDatabase,
  context: ImportContext,
  row: Array<string>,
): Promise<RowOutcome> {
  const mapped = mapRowToPartialFields(row, context.columnMapping);
  const parsedFields = studentFieldsSchema.safeParse({
    firstName: mapped.firstName,
    lastName: mapped.lastName,
    preferredName: mapped.preferredName ?? "",
    notes: mapped.notes ?? "",
    email: mapped.email ?? "",
  });

  if (!parsedFields.success) {
    throw new Error(
      parsedFields.error.issues[0]?.message ??
        "That student row could not be imported. Check the values in that row.",
    );
  }

  const fields = parsedFields.data;
  const saved = await saveStudentRow(db, context, fields);
  const enrolmentError = context.enrolment
    ? await enrolStudent(db, context.enrolment, saved.studentId)
    : null;

  return { ...saved, enrolmentError };
}

async function saveStudentRow(
  db: GradebookDatabase,
  context: ImportContext,
  fields: StudentFields,
): Promise<{ kind: RowOutcome["kind"]; studentId: number }> {
  if (context.matchAction === "create" || !context.index) {
    return createIndexedStudent(db, context.index, fields);
  }

  if (!context.matchRule) {
    throw new Error(
      "A match rule is required when skipping or updating matched students. Choose to match by name or by email.",
    );
  }

  const matches = findMatchingStudents(context.index, fields, context.matchRule);

  if (matches.length > 1) {
    throw new Error(
      "More than one student matches this row. Remove the duplicate students or change the match rule, then import this row again.",
    );
  }

  const match = matches[0];

  if (!match) {
    return createIndexedStudent(db, context.index, fields);
  }

  if (context.matchAction === "skip") {
    return { kind: "skipped", studentId: match.id };
  }

  const mapping = context.columnMapping;
  const updated = await updateStudent(db, {
    id: match.id,
    firstName: fields.firstName,
    lastName: fields.lastName,
    preferredName: mapping.preferredName === null ? match.preferredName : fields.preferredName,
    email: mapping.email === null ? match.email : fields.email,
    notes: mapping.notes === null ? match.notes : fields.notes,
  });
  unindexStudent(context.index, match);
  indexStudent(context.index, updated);

  return { kind: "updated", studentId: updated.id };
}

async function createIndexedStudent(
  db: GradebookDatabase,
  index: StudentIndex | null,
  fields: StudentFields,
): Promise<{ kind: "created"; studentId: number }> {
  const created = await createStudent(db, fields);

  if (index) {
    indexStudent(index, created);
  }

  return { kind: "created", studentId: created.id };
}

async function enrolStudent(
  db: GradebookDatabase,
  target: ClassEnrolmentTarget,
  studentId: number,
): Promise<string | null> {
  if (target.enrolledStudentIds.has(studentId)) {
    return null;
  }

  try {
    await addStudentToClass(db, { ...target.lookup, studentId });
    target.enrolledStudentIds.add(studentId);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function buildStudentIndex(allStudents: Array<Student>): StudentIndex {
  const index: StudentIndex = { byName: new Map(), byEmail: new Map() };

  for (const student of allStudents) {
    indexStudent(index, student);
  }

  return index;
}

function indexStudent(index: StudentIndex, student: Student): void {
  appendToIndex(index.byName, nameKey(student.firstName, student.lastName), student);

  const email = emailKey(student.email);
  if (email !== "") {
    appendToIndex(index.byEmail, email, student);
  }
}

function unindexStudent(index: StudentIndex, student: Student): void {
  removeFromIndex(index.byName, nameKey(student.firstName, student.lastName), student.id);
  removeFromIndex(index.byEmail, emailKey(student.email), student.id);
}

function appendToIndex(map: Map<string, Array<Student>>, key: string, student: Student): void {
  const existing = map.get(key);

  if (existing) {
    existing.push(student);
    return;
  }

  map.set(key, [student]);
}

function removeFromIndex(map: Map<string, Array<Student>>, key: string, studentId: number): void {
  const remaining = (map.get(key) ?? []).filter((student) => student.id !== studentId);

  if (remaining.length === 0) {
    map.delete(key);
    return;
  }

  map.set(key, remaining);
}

function findMatchingStudents(
  index: StudentIndex,
  fields: StudentFields,
  matchRule: StudentImportMatchRule,
): Array<Student> {
  if (matchRule === "email") {
    const email = emailKey(fields.email);
    return email === "" ? [] : (index.byEmail.get(email) ?? []);
  }

  return index.byName.get(nameKey(fields.firstName, fields.lastName)) ?? [];
}

function nameKey(firstName: string, lastName: string): string {
  return `${firstName.trim().toLowerCase()}\u0000${lastName.trim().toLowerCase()}`;
}

function emailKey(email: string): string {
  return email.trim().toLowerCase();
}

function mapRowToPartialFields(
  row: Array<string>,
  mapping: StudentImportColumnMapping,
): {
  firstName: string;
  lastName: string;
  preferredName: string | undefined;
  email: string | undefined;
  notes: string | undefined;
} {
  return {
    firstName: cellAt(row, mapping.firstName),
    lastName: cellAt(row, mapping.lastName),
    preferredName: mapping.preferredName === null ? undefined : cellAt(row, mapping.preferredName),
    email: mapping.email === null ? undefined : cellAt(row, mapping.email),
    notes: mapping.notes === null ? undefined : cellAt(row, mapping.notes),
  };
}

function cellAt(row: Array<string>, index: number): string {
  return (row[index] ?? "").trim();
}

function validateMappingIndexes(mapping: StudentImportColumnMapping, columnCount: number): void {
  const indexes = [
    mapping.firstName,
    mapping.lastName,
    mapping.preferredName,
    mapping.email,
    mapping.notes,
  ].filter((value): value is number => value !== null);

  for (const index of indexes) {
    if (index >= columnCount) {
      throw new Error(
        "A mapped column is outside the spreadsheet. Go back, choose the file again, and check the column mapping.",
      );
    }
  }

  if (mapping.firstName === mapping.lastName) {
    throw new Error(
      "First name and last name must map to different columns. Choose a different column for one of them.",
    );
  }
}

function assertRowLimit(dataRowCount: number): void {
  if (dataRowCount > STUDENT_IMPORT_MAX_ROWS) {
    throw new Error(
      `That spreadsheet has more than ${STUDENT_IMPORT_MAX_ROWS.toLocaleString("en-GB")} student rows. Split it into smaller files and import them one at a time.`,
    );
  }
}

async function readSpreadsheetGrid(
  contents: Array<number>,
  fileName: string,
): Promise<SpreadsheetGrid> {
  const lowerName = fileName.trim().toLowerCase();
  const bytes = Uint8Array.from(contents);
  let rows: Array<SpreadsheetRow>;

  if (lowerName.endsWith(".csv")) {
    rows = parseCsvGrid(bytes);
  } else if (lowerName.endsWith(".xlsx")) {
    rows = await parseXlsxGrid(bytes);
  } else {
    throw new Error(
      "Choose a CSV or Excel (.xlsx) spreadsheet. Other file types are not supported.",
    );
  }

  if (rows.length === 0) {
    throw new Error(
      "That spreadsheet has no rows. Add a header row and at least one student, then choose the file again.",
    );
  }

  return { rows };
}

function parseCsvGrid(bytes: Uint8Array): Array<SpreadsheetRow> {
  const text = new TextDecoder("utf-8").decode(bytes);
  let records: unknown;

  try {
    records = parseCsv(text, {
      bom: true,
      relax_column_count: true,
      skip_empty_lines: true,
      info: true,
    });
  } catch {
    throw csvReadError();
  }

  if (!Array.isArray(records)) {
    throw csvReadError();
  }

  return records.map((entry) => {
    if (!isRecord(entry) || !Array.isArray(entry.record) || !isRecord(entry.info)) {
      throw csvReadError();
    }

    const lines = entry.info.lines;
    if (typeof lines !== "number") {
      throw csvReadError();
    }

    const cells = entry.record.map((cell) => (cell == null ? "" : String(cell).trim()));
    const embeddedNewlines = cells.reduce((total, cell) => total + countNewlines(cell), 0);

    return { sourceRow: Math.max(1, lines - embeddedNewlines), cells };
  });
}

function csvReadError(): Error {
  return new Error(
    "That CSV file could not be read. Check that it is a valid CSV saved as UTF-8, then choose it again.",
  );
}

function countNewlines(value: string): number {
  return value.split("\n").length - 1;
}

async function parseXlsxGrid(bytes: Uint8Array): Promise<Array<SpreadsheetRow>> {
  const workbook = new ExcelJS.Workbook();
  const chunk = Buffer.alloc(bytes.byteLength);
  chunk.set(bytes);

  try {
    await workbook.xlsx.read(Readable.from([chunk]));
  } catch {
    throw new Error(
      "That Excel file could not be read. Check that it is a valid .xlsx file that is not password protected, or export the sheet as CSV and choose that instead.",
    );
  }

  const sheet = workbook.worksheets[0];

  if (!sheet) {
    throw new Error(
      "That Excel workbook has no worksheets. Add a sheet with your students and choose the file again.",
    );
  }

  const rows: Array<SpreadsheetRow> = [];
  let maxColumns = 0;

  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values;
    const cells: Array<string> = [];

    if (Array.isArray(values)) {
      for (let index = 1; index < values.length; index += 1) {
        cells.push(formatExcelCell(values[index]));
      }
    }

    maxColumns = Math.max(maxColumns, cells.length);
    rows.push({ sourceRow: row.number, cells });
  });

  return rows.map((row) => ({ ...row, cells: padRow(row.cells, maxColumns) }));
}

function formatExcelCell(value: unknown, depth = 0): string {
  if (value == null || depth > MAX_EXCEL_VALUE_DEPTH) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (value instanceof Date) {
    return formatExcelDate(value);
  }

  if (Array.isArray(value)) {
    return formatExcelRichText(value, depth);
  }

  if (!isRecord(value)) {
    return "";
  }

  if (Array.isArray(value.richText)) {
    return formatExcelRichText(value.richText, depth);
  }

  if ("text" in value) {
    return formatExcelCell(value.text, depth + 1);
  }

  if ("result" in value) {
    return formatExcelCell(value.result, depth + 1);
  }

  return "";
}

function formatExcelRichText(parts: Array<unknown>, depth: number): string {
  return parts
    .map((part) =>
      isRecord(part) ? formatExcelCell(part.text, depth + 1) : formatExcelCell(part, depth + 1),
    )
    .join("")
    .trim();
}

function formatExcelDate(value: Date): string {
  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const iso = value.toISOString();
  return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function detectHeaderRow(row: Array<string> | undefined): boolean {
  if (!row || row.length === 0) {
    return false;
  }

  const cells = row.map((cell) => cell.trim()).filter((cell) => cell !== "");
  if (cells.length === 0) {
    return false;
  }

  const allNonNumeric = cells.every((cell) => !isPureNumber(cell));
  const hasKeyword = cells.some((cell) => HEADER_KEYWORDS.test(cell));
  return allNonNumeric && hasKeyword;
}

function isPureNumber(value: string): boolean {
  return /^-?\d+(\.\d+)?$/.test(value);
}

function buildColumns(
  rows: Array<Array<string>>,
  headerDetected: boolean,
): Array<{ index: number; label: string }> {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const header = headerDetected ? rows[0] : undefined;

  return Array.from({ length: width }, (_, index) => {
    const label = header?.[index]?.trim();
    return {
      index,
      label: label && label.length > 0 ? label : `Column ${index + 1}`,
    };
  });
}

function padRow(row: Array<string>, width: number): Array<string> {
  const padded = row.slice(0, width);
  while (padded.length < width) {
    padded.push("");
  }
  return padded;
}

async function loadRememberedMapping(
  db: GradebookDatabase,
  headers: Array<string>,
): Promise<StudentImportColumnMapping | null> {
  const memory = await readMappingMemory(db);
  const stored = memory.mappings[fingerprintHeaders(headers)];
  return stored ?? null;
}

async function saveRememberedMapping(
  db: GradebookDatabase,
  headers: Array<string>,
  mapping: StudentImportColumnMapping,
): Promise<void> {
  const memory = await readMappingMemory(db);
  memory.mappings[fingerprintHeaders(headers)] = mapping;
  await writeMappingMemory(db, memory);
}

function fingerprintHeaders(headers: Array<string>): string {
  return headers.map((header) => header.trim().toLowerCase()).join("\u0000");
}

async function readMappingMemory(db: GradebookDatabase): Promise<MappingMemoryFile> {
  const rows = await db
    .select({ value: appMetadata.value })
    .from(appMetadata)
    .where(eq(appMetadata.key, STUDENT_IMPORT_MAPPING_KEY))
    .limit(1);
  const raw = rows[0]?.value;

  if (!raw) {
    return { mappings: {} };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const memory = mappingMemorySchema.safeParse(parsed);
    if (memory.success) {
      return memory.data;
    }
  } catch {
    return { mappings: {} };
  }

  return { mappings: {} };
}

async function writeMappingMemory(db: GradebookDatabase, memory: MappingMemoryFile): Promise<void> {
  const value = JSON.stringify(memory);
  const existing = await db
    .select({ key: appMetadata.key })
    .from(appMetadata)
    .where(eq(appMetadata.key, STUDENT_IMPORT_MAPPING_KEY))
    .limit(1);

  if (existing[0]) {
    await db
      .update(appMetadata)
      .set({ value })
      .where(eq(appMetadata.key, STUDENT_IMPORT_MAPPING_KEY));
    return;
  }

  await db.insert(appMetadata).values({
    key: STUDENT_IMPORT_MAPPING_KEY,
    value,
  });
}
