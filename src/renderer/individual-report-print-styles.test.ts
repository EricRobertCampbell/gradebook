import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rendererDir = dirname(fileURLToPath(import.meta.url));

describe("individual report print styles", () => {
  it("keeps shared no-print stronger than ordinary layout display rules", () => {
    const appCss = readRendererFile("App.css");
    const printBlock = mediaPrintBlock(appCss);

    expect(printBlock).toMatch(/body\s+\.no-print\b/);
    expect(printBlock).toMatch(/display\s*:\s*none\b/i);
    expect(printBlock).not.toMatch(/!important/i);
  });

  it("hides report actions in the page print stylesheet that also sets their flex layout", () => {
    const pageCss = readRendererFile("StudentClassReportPage.css");
    const printBlock = mediaPrintBlock(pageCss);

    expect(pageCss).toMatch(/\.individual-report-actions\s*\{[^}]*display\s*:\s*flex/s);
    expect(printBlock).toMatch(/\.individual-report-actions\s*\{[^}]*display\s*:\s*none/s);
  });

  it("marks report screen chrome with no-print in the page source", () => {
    const source = readRendererFile("StudentClassReportPage.tsx");

    expect(source).toContain('className="eyebrow no-print"');
    expect(source).toContain("individual-report-actions no-print");
    expect(source).toContain('className="muted no-print"');
    expect(source).toContain('className="no-print"');
    expect(source).toContain("back-link no-print");
  });
});

function readRendererFile(fileName: string): string {
  return readFileSync(join(rendererDir, fileName), "utf8");
}

function mediaPrintBlock(css: string): string {
  const start = css.indexOf("@media print");
  expect(start).toBeGreaterThanOrEqual(0);

  const open = css.indexOf("{", start);
  expect(open).toBeGreaterThan(start);

  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    const character = css[index];
    if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return css.slice(open + 1, index);
      }
    }
  }

  throw new Error("Unclosed @media print block");
}
