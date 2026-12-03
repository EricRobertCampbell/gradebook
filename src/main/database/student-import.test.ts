import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import ExcelJS from "exceljs";
import { afterEach, describe, expect, it } from "vitest";
import { STUDENT_IMPORT_MAX_ROWS } from "../../shared/constants";
import { bootstrapDatabase } from "./client";
import { createSchoolYear } from "./school-years";
import { createClass } from "./classes";
import { addStudentToClass, listStudentsForClass } from "./enrolments";
import { applyStudentImport, previewStudentImport } from "./student-import";
import { createStudent, listStudents } from "./students";

const createdDirectories: Array<string> = [];

afterEach(async () => {
  await Promise.all(
    createdDirectories
      .splice(0)
      .map((directory) => fs.rm(directory, { recursive: true, force: true })),
  );
});

describe("student spreadsheet import", () => {
  it("previews CSV headers and creates students on apply", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const contents = bytesFromText("First,Last,Email\nAda,Lovelace,ada@school.test\n");
      const preview = await previewStudentImport(db, {
        contents,
        fileName: "students.csv",
      });

      expect(preview.headerDetected).toBe(true);
      expect(preview.columns.map((column) => column.label)).toEqual(["First", "Last", "Email"]);
      expect(preview.previewRows).toEqual([
        ["First", "Last", "Email"],
        ["Ada", "Lovelace", "ada@school.test"],
      ]);

      const result = await applyStudentImport(db, {
        contents,
        fileName: "students.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: 2,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "create",
      });

      expect(result).toMatchObject({ created: 1, updated: 0, skipped: 0, failed: [] });
      await expect(listStudents(db)).resolves.toEqual([
        expect.objectContaining({
          firstName: "Ada",
          lastName: "Lovelace",
          email: "ada@school.test",
          preferredName: "",
          notes: "",
        }),
      ]);
    } finally {
      sqlite.close();
    }
  });

  it("imports the first sheet of an xlsx workbook", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const contents = await bytesFromXlsx([
        ["Given", "Family"],
        ["Grace", "Hopper"],
      ]);
      const result = await applyStudentImport(db, {
        contents,
        fileName: "roster.xlsx",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: null,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "create",
      });

      expect(result.created).toBe(1);
      await expect(listStudents(db)).resolves.toEqual([
        expect.objectContaining({ firstName: "Grace", lastName: "Hopper" }),
      ]);
    } finally {
      sqlite.close();
    }
  });

  it("skips matches, updates matches, and creates when unmatched", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const existing = await createStudent(db, {
        firstName: "Ada",
        lastName: "Lovelace",
        preferredName: "Ada",
        notes: "old",
        email: "ada@school.test",
      });

      const skipResult = await applyStudentImport(db, {
        contents: bytesFromText("First,Last,Email\nAda,Lovelace,ada@school.test\n"),
        fileName: "students.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: 2,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "email",
      });
      expect(skipResult).toMatchObject({ created: 0, updated: 0, skipped: 1 });
      expect(skipResult.studentIds).toEqual([existing.id]);

      const updateResult = await applyStudentImport(db, {
        contents: bytesFromText("First,Last,Email,Notes\nAda,Lovelace,ada@school.test,\n"),
        fileName: "students.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: 2,
          notes: 3,
        },
        firstRowIsHeader: true,
        matchAction: "update",
        matchRule: "name",
      });
      expect(updateResult.updated).toBe(1);
      await expect(listStudents(db)).resolves.toEqual([
        expect.objectContaining({ id: existing.id, notes: "", preferredName: "Ada" }),
      ]);

      const createUnmatched = await applyStudentImport(db, {
        contents: bytesFromText("First,Last\nAlan,Turing\n"),
        fileName: "students.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: null,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "name",
      });
      expect(createUnmatched.created).toBe(1);
    } finally {
      sqlite.close();
    }
  });

  it("fails ambiguous matches and invalid emails while importing valid rows", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await createStudent(db, studentFields("Sam", "Smith", "a@school.test"));
      await createStudent(db, studentFields("Sam", "Smith", "b@school.test"));

      const result = await applyStudentImport(db, {
        contents: bytesFromText(
          "First,Last,Email\nSam,Smith,\nValid,Student,ok@school.test\nBad,Email,not-an-email\n",
        ),
        fileName: "students.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: 2,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "update",
        matchRule: "name",
      });

      expect(result.created).toBe(1);
      expect(result.failed).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            rowNumber: 2,
            message: expect.stringContaining("More than one student matches this row."),
          }),
          expect.objectContaining({
            rowNumber: 4,
            message: "Enter a valid email address.",
          }),
        ]),
      );
    } finally {
      sqlite.close();
    }
  });

  it("enrols created and skipped students into a class and remembers mappings", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await createSchoolYear(db, "2026-2027");
      await createClass(db, {
        schoolYearName: "2026-2027",
        displayName: "Math",
        internalName: "math-1",
        subject: "Mathematics",
        section: "",
        notes: "Year 10 maths",
      });
      const existing = await createStudent(db, studentFields("Ada", "Lovelace", "ada@school.test"));

      const contents = bytesFromText(
        "First,Last,Email\nAda,Lovelace,ada@school.test\nGrace,Hopper,grace@school.test\n",
      );
      const result = await applyStudentImport(db, {
        contents,
        fileName: "class.csv",
        columnMapping: {
          firstName: 0,
          lastName: 1,
          preferredName: null,
          email: 2,
          notes: null,
        },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "email",
        classEnrolment: { schoolYearName: "2026-2027", internalName: "math-1" },
      });

      expect(result.skipped).toBe(1);
      expect(result.created).toBe(1);
      const enrolled = await listStudentsForClass(db, {
        schoolYearName: "2026-2027",
        internalName: "math-1",
      });
      expect(enrolled.map((student) => student.id).sort()).toEqual(
        [existing.id, ...result.studentIds.filter((id) => id !== existing.id)].sort(),
      );

      const preview = await previewStudentImport(db, {
        contents: bytesFromText("First,Last,Email\n"),
        fileName: "class.csv",
      });
      expect(preview.rememberedMapping).toEqual({
        firstName: 0,
        lastName: 1,
        preferredName: null,
        email: 2,
        notes: null,
      });
    } finally {
      sqlite.close();
    }
  });
  it("rejects the whole import up front when the class does not exist", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await expect(
        applyStudentImport(db, {
          contents: bytesFromText("First,Last\nAda,Lovelace\n"),
          fileName: "class.csv",
          columnMapping: {
            firstName: 0,
            lastName: 1,
            preferredName: null,
            email: null,
            notes: null,
          },
          firstRowIsHeader: true,
          matchAction: "create",
          classEnrolment: { schoolYearName: "2026-2027", internalName: "missing" },
        }),
      ).rejects.toThrow(/class was not found/);
      await expect(listStudents(db)).resolves.toEqual([]);
    } finally {
      sqlite.close();
    }
  });

  it("does not report already enrolled students as failures", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await createSchoolYear(db, "2026-2027");
      await createClass(db, {
        schoolYearName: "2026-2027",
        displayName: "Math",
        internalName: "math-1",
        subject: "Mathematics",
        section: "",
        notes: "Year 10 maths",
      });
      const existing = await createStudent(db, studentFields("Ada", "Lovelace", "ada@school.test"));
      const lookup = { schoolYearName: "2026-2027", internalName: "math-1" };
      await addStudentToClass(db, { ...lookup, studentId: existing.id });

      const result = await applyStudentImport(db, {
        contents: bytesFromText("First,Last,Email\nAda,Lovelace,ada@school.test\n"),
        fileName: "class.csv",
        columnMapping: { firstName: 0, lastName: 1, preferredName: null, email: 2, notes: null },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "email",
        classEnrolment: lookup,
      });

      expect(result).toMatchObject({ skipped: 1, failed: [] });
      await expect(listStudentsForClass(db, lookup)).resolves.toHaveLength(1);
    } finally {
      sqlite.close();
    }
  });

  it("creates a new student when the match rule is email and the cell is empty", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await createStudent(db, studentFields("Ada", "Lovelace", ""));

      const result = await applyStudentImport(db, {
        contents: bytesFromText("First,Last,Email\nAda,Lovelace,\n"),
        fileName: "students.csv",
        columnMapping: { firstName: 0, lastName: 1, preferredName: null, email: 2, notes: null },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "email",
      });

      expect(result).toMatchObject({ created: 1, skipped: 0, failed: [] });
      await expect(listStudents(db)).resolves.toHaveLength(2);
    } finally {
      sqlite.close();
    }
  });

  it("matches rows against students created earlier in the same import", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const result = await applyStudentImport(db, {
        contents: bytesFromText("First,Last\nAda,Lovelace\nada,LOVELACE\n"),
        fileName: "students.csv",
        columnMapping: { firstName: 0, lastName: 1, preferredName: null, email: null, notes: null },
        firstRowIsHeader: true,
        matchAction: "skip",
        matchRule: "name",
      });

      expect(result).toMatchObject({ created: 1, skipped: 1, failed: [] });
      expect(result.studentIds[0]).toBe(result.studentIds[1]);
    } finally {
      sqlite.close();
    }
  });

  it("formats rich text, hyperlink, formula, and date cells from xlsx", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Sheet1");
      sheet.addRow(["First", "Last", "Notes"]);
      const row = sheet.addRow(["", "", ""]);
      row.getCell(1).value = {
        richText: [{ text: "Ad" }, { text: "a", font: { bold: true } }],
      };
      row.getCell(2).value = { text: "Lovelace", hyperlink: "https://example.test" };
      row.getCell(3).value = new Date(Date.UTC(2026, 8, 1));
      const buffer = await workbook.xlsx.writeBuffer();

      const result = await applyStudentImport(db, {
        contents: Array.from(new Uint8Array(buffer)),
        fileName: "rich.xlsx",
        columnMapping: { firstName: 0, lastName: 1, preferredName: null, email: null, notes: 2 },
        firstRowIsHeader: true,
        matchAction: "create",
      });

      expect(result).toMatchObject({ created: 1, failed: [] });
      await expect(listStudents(db)).resolves.toEqual([
        expect.objectContaining({ firstName: "Ada", lastName: "Lovelace", notes: "2026-09-01" }),
      ]);
    } finally {
      sqlite.close();
    }
  });

  it("only detects a header row when a cell looks like a student field", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const names = await previewStudentImport(db, {
        contents: bytesFromText("Ada,Lovelace\nGrace,Hopper\n"),
        fileName: "names.csv",
      });
      expect(names.headerDetected).toBe(false);
      expect(names.columns.map((column) => column.label)).toEqual(["Column 1", "Column 2"]);

      const headed = await previewStudentImport(db, {
        contents: bytesFromText("First Name,Surname\nAda,Lovelace\n"),
        fileName: "headed.csv",
      });
      expect(headed.headerDetected).toBe(true);
    } finally {
      sqlite.close();
    }
  });

  it("reports source row numbers for CSV and xlsx failures", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      const mapping = { firstName: 0, lastName: 1, preferredName: null, email: null, notes: null };
      const csvResult = await applyStudentImport(db, {
        contents: bytesFromText("First,Last\n\nAda,Lovelace\n\nBroken,\n"),
        fileName: "gaps.csv",
        columnMapping: mapping,
        firstRowIsHeader: true,
        matchAction: "create",
      });
      expect(csvResult.created).toBe(1);
      expect(csvResult.failed.map((failure) => failure.rowNumber)).toEqual([5]);

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Sheet1");
      sheet.getRow(1).values = ["First", "Last"];
      sheet.getRow(2).values = ["Grace", "Hopper"];
      sheet.getRow(4).values = ["Broken", ""];
      const buffer = await workbook.xlsx.writeBuffer();
      const xlsxResult = await applyStudentImport(db, {
        contents: Array.from(new Uint8Array(buffer)),
        fileName: "gaps.xlsx",
        columnMapping: mapping,
        firstRowIsHeader: true,
        matchAction: "create",
      });
      expect(xlsxResult.created).toBe(1);
      expect(xlsxResult.failed.map((failure) => failure.rowNumber)).toEqual([4]);
    } finally {
      sqlite.close();
    }
  });

  it("rejects unreadable xlsx files and sheets over the row limit with next steps", async () => {
    const { db, sqlite } = await openTestDatabase();

    try {
      await expect(
        previewStudentImport(db, {
          contents: bytesFromText("not a zip file"),
          fileName: "broken.xlsx",
        }),
      ).rejects.toThrow(/could not be read.*export the sheet as CSV/);

      const rows = ["First,Last"];
      for (let index = 0; index <= STUDENT_IMPORT_MAX_ROWS; index += 1) {
        rows.push(`First${index},Last${index}`);
      }
      await expect(
        previewStudentImport(db, {
          contents: bytesFromText(rows.join("\n")),
          fileName: "big.csv",
        }),
      ).rejects.toThrow(/more than 5,000 student rows.*Split it/);
    } finally {
      sqlite.close();
    }
  });
});

async function openTestDatabase() {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "gradebook-student-import-"));
  createdDirectories.push(directory);
  return bootstrapDatabase({
    databasePath: path.join(directory, "test.sqlite"),
    migrationsFolder: path.resolve(process.cwd(), "drizzle"),
  });
}

function bytesFromText(text: string): Array<number> {
  return Array.from(new TextEncoder().encode(text));
}

async function bytesFromXlsx(rows: Array<Array<string>>): Promise<Array<number>> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sheet1");
  for (const row of rows) {
    sheet.addRow(row);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return Array.from(new Uint8Array(buffer));
}

function studentFields(firstName: string, lastName: string, email: string) {
  return {
    firstName,
    lastName,
    preferredName: "",
    notes: "",
    email,
  };
}
