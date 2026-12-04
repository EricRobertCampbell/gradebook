# Findings — optional z-scores

Requirements: `.ai/requirements/optional-z-scores.md` (issue 86).

## Relevant files

| Path                                          | Role                                                                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/renderer/components/ClassGradeTable.tsx` | Class grade table: mark + percent cells, category/sub-category/course summaries, Class average row, toolbar |
| `src/renderer/components/ClassGradeTable.css` | Dense table layout; percent and summary cell styles                                                         |
| `src/renderer/ClassPage.tsx`                  | Loads gradebook and renders `ClassGradeTable`                                                               |
| `src/shared/grades.ts`                        | `mean`, `formatGradePercent`, `workCountsTowardAverage`, mark presentation                                  |
| `src/shared/grades.test.ts`                   | Coverage for those helpers                                                                                  |
| `src/shared/grade-distribution.ts`            | Uses `simple-statistics` for mean/median/density of countable marks                                         |
| `src/renderer/home-visit.ts`                  | Pattern for injecting `Storage` and reading/writing a key                                                   |
| `src/main/database/gradebook.ts`              | Builds per-student percents; no z-score today                                                               |

## Current behaviour

- Assessment cells: editable raw mark in one `<td>`, percent (or `E`/`NHI`) in the next `<td>`. Goals optional.
- Category / sub-category / course: summary percent via `formatGradePercent`, or “Excused”.
- `classAverages` (file-local in `ClassGradeTable.tsx`) builds the Class average row:
  - Course / category / sub-category: `mean` of each student’s percent for that scope (`null` dropped by `mean`).
  - Work: `mean` of percents only where `workCountsTowardAverage(workGrade)` is true (counted or NHI; not exempt/excused/missing).
- No standard deviation or z-score exists anywhere.
- Toolbar today: right-aligned “Add category” only. No display toggles.
- Persistence pattern: `home-visit.ts` uses `sessionStorage` with an injectable `Storage` for tests. No `localStorage` preference helpers yet.

## Architecture

- Renderer → `window.gradebook` → main → Drizzle → SQLite. Grade maths for display already happens in the renderer from `ClassGradebook`.
- Z-score display can stay pure shared helpers + renderer UI. No schema, IPC, or preload changes.
- `simple-statistics` is already a dependency (used by grade-distribution). Prefer `sampleStandardDeviation` from it, or a thin wrapper next to `mean` in shared code, so issue 56 can reuse the same helpers later.

## Membership rules to preserve

Z-score mean and sample SD for a column must use the same student percents as that column’s class average:

- Work: only rows where `workCountsTowardAverage` is true.
- Category / sub-category / course: each student’s stored percent for that scope (already `null` when excused or empty).

## Toggle availability

Requirements: hide a scope-type toggle when fewer than two comparable values exist **for that scope type**. Edge case: offer the assessment toggle when **at least one** work column has ≥2 comparable percents; columns with fewer than two do not invent z-scores.

Zero sample SD (n ≥ 2, all values equal): toggle may stay available; cells show the dash empty state.

## UI surface

- Four independent toggles: assessments, categories, sub-categories, course.
- Remembered across visits (requirements). Closest existing pattern is storage helpers with injectable `Storage`; use `localStorage` keyed by class so classes do not share toggles.
- When on, show z-score **in addition to** existing mark/percent. Open requirement: beside mark, percent, or both — plan chooses beside the **percent** (and summary percent / course total) so mark entry stays uncluttered.
- Legend or accessible description when any toggle is on.
- Class average row does not get z-scores.

## Tests

- Shared unit tests for sample SD, z-score, formatting, toggle availability, and membership (including NHI zero, exempt exclusion, excused category nulls, n < 2, zero SD → null/dash).
- Storage helper unit tests mirroring `home-visit.test.ts`.
- No main-process tests required unless code moves there (it should not).

## Constraints and risks

- Dense table: extra text in percent cells must stay compact (one decimal, signed).
- `ClassGradeTable.tsx` is already large; prefer extracting z-score stats and toggle storage into small modules rather than growing the table file further.
- Do not change how percents or class averages are calculated; only reuse their membership.
- Individual report (issue 56) is out of scope for UI; shared calculation must be importable there later.
