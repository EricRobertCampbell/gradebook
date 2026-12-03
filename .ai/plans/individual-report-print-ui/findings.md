# Findings — individual-report-print-ui

Requirements: [individual-report-print-ui](../../requirements/individual-report-print-ui.md). Issue [#47](https://github.com/EricRobertCampbell/gradebook/issues/47).

## Relevant files

| Path                                                    | Role                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/renderer/StudentClassReportPage.tsx`               | Individual report page; Print report, graph link, back links, eyebrow, loading, `ErrorDisplay`               |
| `src/renderer/StudentClassReportPage.css`               | Layout including `.individual-report-actions { display: flex }` and a `@media print` block for table colours |
| `src/renderer/App.tsx` / `App.css`                      | Global app bar, development banner; shared `@media print` hides `.app-bar`, `.dev-banner`, `.no-print`       |
| `src/renderer/styles.css`                               | Shared `.eyebrow` styles (no print rules)                                                                    |
| `src/renderer/components/common/ErrorDisplay.tsx`       | Alert block for load failures; no `no-print` today                                                           |
| `src/renderer/student-class-report-details.ts` (+ test) | Pure report-detail helpers already tested beside the page                                                    |
| `vitest.config.ts`                                      | Node environment only; `src/**/*.test.ts` — no DOM / jsdom                                                   |

## Current print behaviour

- **Print report** calls `window.print()` in the renderer. There is no Electron `webContents.print` wrapper.
- Only this page calls `window.print()` (repo-wide search). The “audit other print pages” requirement collapses to confirming that fact and hardening the shared `.no-print` convention.
- Actions use `className="individual-report-actions no-print"`. Back links use `no-print`. App bar / dev banner are targeted by class in `App.css` print rules.

## Root cause (confirmed)

Equal specificity cascade:

1. `App.css` `@media print { .no-print { display: none; } }` (one class).
2. `StudentClassReportPage.css` `.individual-report-actions { display: flex; }` (one class), loaded after `App.css` when the page mounts.
3. In print media both apply; the later flex rule wins, so Print report and the graph control remain visible.

App bar is fine because its screen and print `display` rules live in the same file with print last. Back links have no competing `display` rule.

## Document title

Nothing in the renderer sets `document.title` today. The shell title stays the product default. Setting and restoring `document.title` when the report loads is the smallest way to satisfy “printed copy stays identifiable by student and class” without a PDF pipeline (print dialogs commonly use the document title).

## Testing constraints

- Vitest runs in **node**, not a browser. There is no existing print-media or `getComputedStyle` test.
- Renderer tests are pure helpers (for example `student-class-report-details.test.ts`), not React Testing Library mounts.
- A regression check should therefore be a **node-side** assertion: either a tiny cascade helper fed with the real rule shape, and/or source/CSS contract checks that fail if `.individual-report-actions` can again beat `.no-print` in print. Full Electron print preview is out of band for CI.

## Patterns to reuse

- Colocated page CSS and `no-print` markers already used on this page.
- Pure helpers + colocated `*.test.ts` for report behaviour.
- British English, named exports, `Array<T>`, no `as` (conventions.md).

## Constraints and risks

- Do not hide every `.eyebrow` site-wide; only the report page’s eyebrow is in scope.
- Strengthening `.no-print` (for example `!important` in the shared print block) is the shared convention the requirements ask for; keep it in `App.css` so future print UIs inherit it.
- Avoid `!important` sprawl elsewhere; page-level print overrides for `.individual-report-actions` in the same file as `display: flex` are a belt-and-braces fix for this bug even if shared `.no-print` is hardened.
- No IPC, schema, or main-process changes.

## Potential problems

- Restoring `document.title` on unmount must not clobber another route’s title if navigation is fast; today no other page sets it, so restore-to-previous is enough.
- Loading/error nodes must get `no-print` (or equivalent) even when actions are absent (error / not-enrolled paths).
