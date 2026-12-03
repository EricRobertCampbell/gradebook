import { describe, expect, it } from "vitest";
import { DATABASE_STATUS_SUCCESS_MESSAGE, STUDENT_IMPORT_MAX_BYTES } from "./constants";
import {
  databaseStatusSchema,
  ipcChannels,
  ipcContracts,
  schoolYearNameInputSchema,
  schoolYearNameSchema,
  studentImportApplyInputSchema,
  studentImportPreviewInputSchema,
} from "./ipc";

describe("database status contract", () => {
  it("accepts a successful status payload", () => {
    const status = databaseStatusSchema.parse({
      connected: true,
      message: DATABASE_STATUS_SUCCESS_MESSAGE,
    });

    expect(status).toEqual({
      connected: true,
      message: DATABASE_STATUS_SUCCESS_MESSAGE,
    });
  });

  it("rejects an incomplete status payload", () => {
    expect(() => databaseStatusSchema.parse({ connected: true })).toThrow();
  });

  it("binds the getStatus channel to the shared input and output schemas", () => {
    const contract = ipcContracts[ipcChannels.databaseGetStatus];

    expect(contract.input.parse(undefined)).toBeUndefined();
    expect(contract.output.parse({ connected: false, message: "Unavailable" })).toEqual({
      connected: false,
      message: "Unavailable",
    });
    expect(
      ipcContracts[ipcChannels.databaseExport].output.parse({
        exported: true,
        cancelled: false,
        path: "/tmp/gradebook.sqlite",
      }),
    ).toEqual({
      exported: true,
      cancelled: false,
      path: "/tmp/gradebook.sqlite",
    });
    expect(
      ipcContracts[ipcChannels.databaseImport].output.parse({
        imported: false,
        cancelled: true,
      }),
    ).toEqual({
      imported: false,
      cancelled: true,
    });
  });
});

describe("school year contract", () => {
  it("trims names and rejects empty or reserved values", () => {
    expect(schoolYearNameSchema.parse("  2024-2025  ")).toBe("2024-2025");
    expect(() => schoolYearNameSchema.parse("")).toThrow();
    expect(() => schoolYearNameSchema.parse("settings")).toThrow();
    expect(() => schoolYearNameSchema.parse("students")).toThrow();
    expect(() => schoolYearNameSchema.parse("database")).toThrow();
    expect(schoolYearNameInputSchema.parse({ name: " Year 7 " })).toEqual({ name: "Year 7" });
  });

  it("binds the school year channels to the shared input and output schemas", () => {
    expect(ipcContracts[ipcChannels.schoolYearList].input.parse(undefined)).toBeUndefined();
    expect(
      ipcContracts[ipcChannels.schoolYearCreate].output.parse({ id: 1, name: "2024-2025" }),
    ).toEqual({
      id: 1,
      name: "2024-2025",
    });
    expect(ipcContracts[ipcChannels.schoolYearDelete].output.parse({ deleted: true })).toEqual({
      deleted: true,
    });
  });
});

describe("class contract", () => {
  it("binds the class channels to the shared input and output schemas", () => {
    expect(
      ipcContracts[ipcChannels.classCreate].input.parse({
        schoolYearName: " 2024-2025 ",
        displayName: " Science ",
        internalName: " sci-9 ",
        subject: " Biology ",
        section: " 9A ",
        notes: " Lab ",
      }),
    ).toEqual({
      schoolYearName: "2024-2025",
      displayName: "Science",
      internalName: "sci-9",
      subject: "Biology",
      section: "9A",
      notes: "Lab",
    });
    expect(
      ipcContracts[ipcChannels.classCreate].input.parse({
        schoolYearName: "2024-2025",
        displayName: "Science",
        internalName: "sci-9",
        subject: "",
        section: "  ",
        notes: "  Laboratory course  ",
      }),
    ).toEqual({
      schoolYearName: "2024-2025",
      displayName: "Science",
      internalName: "sci-9",
      subject: "",
      section: "",
      notes: "Laboratory course",
    });
    expect(() =>
      ipcContracts[ipcChannels.classCreate].input.parse({
        schoolYearName: "2024-2025",
        displayName: "Science",
        internalName: "sci-9",
        subject: "Biology",
        section: "9A",
        notes: "",
      }),
    ).toThrow();
    expect(
      ipcContracts[ipcChannels.classList].output.parse([
        {
          id: 1,
          displayName: "Science",
          internalName: "sci-9",
          subject: "Biology",
          section: "9A",
          notes: "",
          schoolYearId: 4,
        },
      ]),
    ).toEqual([
      {
        id: 1,
        displayName: "Science",
        internalName: "sci-9",
        subject: "Biology",
        section: "9A",
        notes: "",
        schoolYearId: 4,
      },
    ]);
    expect(
      ipcContracts[ipcChannels.classList].output.parse([
        {
          id: 2,
          displayName: "History",
          internalName: "his-9",
          subject: "",
          section: "",
          notes: "",
          schoolYearId: 4,
        },
      ]),
    ).toEqual([
      {
        id: 2,
        displayName: "History",
        internalName: "his-9",
        subject: "",
        section: "",
        notes: "",
        schoolYearId: 4,
      },
    ]);
    expect(
      ipcContracts[ipcChannels.classListSubjects].output.parse(["Biology", "English"]),
    ).toEqual(["Biology", "English"]);
    expect(ipcContracts[ipcChannels.classDelete].output.parse({ deleted: true })).toEqual({
      deleted: true,
    });
  });
});

describe("student and parent contracts", () => {
  it("trims student fields and rejects an invalid email", () => {
    expect(
      ipcContracts[ipcChannels.studentCreate].input.parse({
        firstName: " Ada ",
        lastName: " Lovelace ",
        preferredName: " A. ",
        notes: " Notes ",
        email: " ada@school.test ",
      }),
    ).toEqual({
      firstName: "Ada",
      lastName: "Lovelace",
      preferredName: "A.",
      notes: "Notes",
      email: "ada@school.test",
    });
    expect(() =>
      ipcContracts[ipcChannels.studentCreate].input.parse({
        firstName: "Ada",
        lastName: "Lovelace",
        preferredName: "",
        notes: "",
        email: "not-an-email",
      }),
    ).toThrow();
  });

  it("binds parent and enrolment channels to the shared schemas", () => {
    expect(
      ipcContracts[ipcChannels.parentCreateForStudent].input.parse({
        studentId: 2,
        firstName: " Annabella ",
        lastName: " Byron ",
        preferredName: "",
        notes: "",
        emailAddress1: "",
        emailAddress2: " byron@home.test ",
      }),
    ).toEqual({
      studentId: 2,
      firstName: "Annabella",
      lastName: "Byron",
      preferredName: "",
      notes: "",
      emailAddress1: "",
      emailAddress2: "byron@home.test",
    });
    expect(
      ipcContracts[ipcChannels.classStudentAdd].input.parse({
        schoolYearName: "2024-2025",
        internalName: "sci-9",
        studentId: 3,
      }),
    ).toEqual({
      schoolYearName: "2024-2025",
      internalName: "sci-9",
      studentId: 3,
    });
    expect(ipcContracts[ipcChannels.studentDelete].output.parse({ deleted: true })).toEqual({
      deleted: true,
    });
  });
});

describe("grading contracts", () => {
  it("accepts an optional work date", () => {
    const base = {
      subcategoryId: 1,
      name: "Quiz",
      notes: "",
      maximumScore: 10,
      weight: 1,
    };

    expect(ipcContracts[ipcChannels.workCreate].input.parse(base).date).toBeUndefined();
    expect(
      ipcContracts[ipcChannels.workCreate].input.parse({ ...base, date: "2026-09-20" }).date,
    ).toBe("2026-09-20");
    expect(ipcContracts[ipcChannels.workCreate].input.parse({ ...base, date: "" }).date).toBe("");
    expect(
      ipcContracts[ipcChannels.workCreate].input.parse({ ...base, date: null }).date,
    ).toBeNull();
    expect(() =>
      ipcContracts[ipcChannels.workCreate].input.parse({ ...base, date: "20-09-2026" }),
    ).toThrow();
  });

  it("requires a percent or raw change on an adjustment", () => {
    expect(
      ipcContracts[ipcChannels.adjustmentCreate].input.parse({
        assessmentId: 1,
        percentChange: 5,
        rawChange: null,
        description: " Bonus ",
        notes: "  ",
      }),
    ).toEqual({
      assessmentId: 1,
      percentChange: 5,
      rawChange: null,
      description: "Bonus",
      notes: "",
    });
    expect(() =>
      ipcContracts[ipcChannels.adjustmentCreate].input.parse({
        assessmentId: 1,
        percentChange: null,
        rawChange: null,
        description: "Bonus",
        notes: "",
      }),
    ).toThrow();
  });

  it("binds the gradebook channel to the shared output schema", () => {
    expect(
      ipcContracts[ipcChannels.gradingGetGradebook].output.parse({
        categories: [],
        students: [],
      }),
    ).toEqual({
      categories: [],
      students: [],
    });
  });

  it("binds the reorder channels to the shared input and output schemas", () => {
    expect(
      ipcContracts[ipcChannels.categoryReorder].input.parse({
        schoolYearName: "2024-2025",
        internalName: "sci-9",
        orderedIds: [2, 1],
      }),
    ).toEqual({
      schoolYearName: "2024-2025",
      internalName: "sci-9",
      orderedIds: [2, 1],
    });
    expect(
      ipcContracts[ipcChannels.categoryReorderChildren].input.parse({
        categoryId: 4,
        items: [
          { kind: "work", id: 9 },
          { kind: "subcategory", id: 3 },
        ],
      }),
    ).toEqual({
      categoryId: 4,
      items: [
        { kind: "work", id: 9 },
        { kind: "subcategory", id: 3 },
      ],
    });
    expect(
      ipcContracts[ipcChannels.subcategoryReorderWorks].input.parse({
        subcategoryId: 3,
        orderedIds: [8, 7],
      }),
    ).toEqual({
      subcategoryId: 3,
      orderedIds: [8, 7],
    });
    expect(ipcContracts[ipcChannels.categoryReorder].output.parse({ reordered: true })).toEqual({
      reordered: true,
    });
  });

  it("requires an excuse to name exactly one category or sub-category", () => {
    expect(
      ipcContracts[ipcChannels.excuseSet].input.parse({
        categoryId: 4,
        studentId: 2,
        excused: true,
      }),
    ).toMatchObject({ categoryId: 4, studentId: 2, excused: true });
    expect(
      ipcContracts[ipcChannels.excuseSetAll].input.parse({
        subcategoryId: 3,
        excused: false,
      }),
    ).toMatchObject({ subcategoryId: 3, excused: false });
    expect(ipcContracts[ipcChannels.excuseSet].output.parse({ excused: true })).toEqual({
      excused: true,
    });
    expect(
      ipcContracts[ipcChannels.excuseSetAll].output.parse({ excusedStudentIds: [2, 5] }),
    ).toEqual({ excusedStudentIds: [2, 5] });
    expect(() =>
      ipcContracts[ipcChannels.excuseSet].input.parse({
        categoryId: 4,
        subcategoryId: 3,
        studentId: 2,
        excused: true,
      }),
    ).toThrow("An excuse needs exactly one category or sub-category.");
    expect(() => ipcContracts[ipcChannels.excuseSetAll].input.parse({ excused: true })).toThrow(
      "An excuse needs exactly one category or sub-category.",
    );
  });
});

describe("assessment note contract", () => {
  it("trims assessment notes and accepts an unmarked clear", () => {
    expect(
      ipcContracts[ipcChannels.assessmentUpsert].input.parse({
        workId: 1,
        studentId: 2,
        score: 8,
        notes: "  Late  ",
      }),
    ).toMatchObject({ notes: "Late" });
    expect(
      ipcContracts[ipcChannels.assessmentUpsert].input.parse({
        workId: 1,
        studentId: 2,
        score: 8,
        notes: "   ",
      }),
    ).toMatchObject({ notes: "" });
    expect(
      ipcContracts[ipcChannels.assessmentClearMark].input.parse({
        workId: 1,
        studentId: 2,
        notes: "  Kept  ",
      }),
    ).toEqual({ workId: 1, studentId: 2, notes: "Kept" });
    expect(ipcContracts[ipcChannels.assessmentClearMark].output.parse({ kept: false })).toEqual({
      kept: false,
    });
  });
});

describe("student import contract", () => {
  it("accepts preview contents and rejects empty or out-of-range bytes", () => {
    const contents = [1, 2, 3];
    expect(studentImportPreviewInputSchema.parse({ contents, fileName: "a.csv" })).toEqual({
      contents,
      fileName: "a.csv",
    });
    expect(() =>
      studentImportPreviewInputSchema.parse({ contents: [], fileName: "a.csv" }),
    ).toThrow();
    expect(() =>
      studentImportPreviewInputSchema.parse({ contents: [256], fileName: "a.csv" }),
    ).toThrow();
    expect(STUDENT_IMPORT_MAX_BYTES).toBeGreaterThan(0);
  });

  it("requires a match rule when skipping or updating", () => {
    const base = {
      contents: [1],
      fileName: "a.csv",
      columnMapping: {
        firstName: 0,
        lastName: 1,
        preferredName: null,
        email: null,
        notes: null,
      },
      firstRowIsHeader: true,
    };

    expect(studentImportApplyInputSchema.parse({ ...base, matchAction: "create" })).toMatchObject({
      matchAction: "create",
    });
    expect(() => studentImportApplyInputSchema.parse({ ...base, matchAction: "skip" })).toThrow();
    expect(
      studentImportApplyInputSchema.parse({
        ...base,
        matchAction: "update",
        matchRule: "email",
      }),
    ).toMatchObject({ matchAction: "update", matchRule: "email" });
  });

  it("binds the import channels to the shared contracts", () => {
    expect(ipcContracts[ipcChannels.studentImportPreview].input).toBe(
      studentImportPreviewInputSchema,
    );
    expect(ipcContracts[ipcChannels.studentImportApply].input).toBe(studentImportApplyInputSchema);
  });
});
