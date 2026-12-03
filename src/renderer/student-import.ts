import {
  DEVELOPMENT_API_STUDENT_IMPORT_APPLY_PATH,
  DEVELOPMENT_API_STUDENT_IMPORT_PREVIEW_PATH,
} from "../shared/development-api";
import {
  studentImportApplyInputSchema,
  studentImportApplyResultSchema,
  studentImportPreviewInputSchema,
  studentImportPreviewResultSchema,
  type StudentImportApplyInput,
  type StudentImportApplyResult,
  type StudentImportPreviewInput,
  type StudentImportPreviewResult,
} from "../shared/ipc";
import { STUDENT_IMPORT_MAX_BYTES } from "../shared/constants";
import { requestDevelopmentApi } from "./development-request";

export async function previewStudentImport(
  input: StudentImportPreviewInput,
): Promise<StudentImportPreviewResult> {
  const parsed = parsePreview(input);

  if (hasPreloadImportApi() && window.gradebook) {
    return window.gradebook.students.importPreview(parsed);
  }

  return studentImportPreviewResultSchema.parse(
    await requestDevelopmentApi(
      DEVELOPMENT_API_STUDENT_IMPORT_PREVIEW_PATH,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      },
      "That spreadsheet could not be read.",
    ),
  );
}

export async function applyStudentImport(
  input: StudentImportApplyInput,
): Promise<StudentImportApplyResult> {
  const parsed = parseApply(input);

  if (hasPreloadImportApi() && window.gradebook) {
    return window.gradebook.students.importApply(parsed);
  }

  return studentImportApplyResultSchema.parse(
    await requestDevelopmentApi(
      DEVELOPMENT_API_STUDENT_IMPORT_APPLY_PATH,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      },
      "The students could not be imported.",
    ),
  );
}

export async function fileToSpreadsheetContents(file: File): Promise<Array<number>> {
  if (file.size === 0) {
    throw new Error("That file is empty. Choose a spreadsheet that has a header row and students.");
  }

  if (file.size > STUDENT_IMPORT_MAX_BYTES) {
    throw new Error(
      `That spreadsheet is larger than ${STUDENT_IMPORT_MAX_BYTES / 1_000_000} MB. Remove extra sheets or columns, or export a smaller CSV, then choose it again.`,
    );
  }

  const buffer = await file.arrayBuffer();
  return Array.from(new Uint8Array(buffer));
}

function hasPreloadImportApi(): boolean {
  return typeof window.gradebook?.students?.importPreview === "function";
}

function parsePreview(input: StudentImportPreviewInput): StudentImportPreviewInput {
  const result = studentImportPreviewInputSchema.safeParse(input);

  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? "That spreadsheet could not be read.");
  }

  return result.data;
}

function parseApply(input: StudentImportApplyInput): StudentImportApplyInput {
  const result = studentImportApplyInputSchema.safeParse(input);

  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? "The students could not be imported.");
  }

  return result.data;
}
