import { describe, expect, it } from "vitest";
import { individualReportDocumentTitle } from "./individual-report-document-title";

describe("individualReportDocumentTitle", () => {
  it("joins student, class, and school year", () => {
    expect(
      individualReportDocumentTitle({
        studentDisplayName: "Ada L.",
        classDisplayName: "Math 10",
        schoolYearName: "2026-2027",
      }),
    ).toBe("Ada L. · Math 10 · 2026-2027");
  });

  it("omits missing segments", () => {
    expect(
      individualReportDocumentTitle({
        studentDisplayName: "Ada L.",
        classDisplayName: null,
        schoolYearName: undefined,
      }),
    ).toBe("Ada L.");
  });

  it("omits blank and whitespace-only segments", () => {
    expect(
      individualReportDocumentTitle({
        studentDisplayName: "  Ada L.  ",
        classDisplayName: "   ",
        schoolYearName: "2026-2027",
      }),
    ).toBe("Ada L. · 2026-2027");
  });

  it("returns an empty string when nothing is available", () => {
    expect(individualReportDocumentTitle({})).toBe("");
  });
});
