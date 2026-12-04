# Plan

Status: Done

Approved on 4 December 2026 by `/runthrough-feature` after plan review. Implementation and automated verification completed the same day.

## Objective

On the class grade table, let the teacher turn on separate optional displays of each student’s sample z-score for assessments, categories, sub-categories, and the course total, beside the existing percent, without changing stored marks or average maths.

Requirements: `.ai/requirements/optional-z-scores.md` (issue 86).

## Scope

- Shared pure helpers for sample standard deviation, z-score, formatting, class-average membership collection, per-column z-scores, and scope-type toggle availability.
- Four independent toggles on the class grade table toolbar; hide a toggle when that scope type has no column with ≥2 comparable percents.
- Show z-scores next to percent / summary / course cells when the matching toggle is on; dash when SD is zero or the student has no comparable percent.
- Remember toggles in `localStorage` per class id.
- Short legend / accessible description when any toggle is on.
- README status sentence for the optional z-score display.
- Unit tests for the shared maths and storage helpers.

Requirements coverage:

| Requirement                                                         | Where this plan meets it                                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1–5 Separate toggles for assessment, category, sub-category, course | Toolbar toggles; independent state                                             |
| 6 In addition to existing score                                     | Z-score beside percent; mark input unchanged                                   |
| 7 Sample SD                                                         | `sampleStandardDeviation` / shared wrapper                                     |
| 8 Hide toggle when not enough students                              | `scopeTypeHasZScores` (≥1 column with n ≥ 2)                                   |
| 9 Class-average membership                                          | Same filters as `classAverages`                                                |
| 10 Shared calculation for issue 56 later                            | `src/shared/class-z-scores.ts` (or grades sibling)                             |
| 11 Remember toggles                                                 | `localStorage` per `classId`                                                   |
| 12 Dash when undefined                                              | `formatZScore(null)` → `—`                                                     |
| 13 Legend / accessible description                                  | Visible legend + `aria` on z-score text                                        |
| 14–20 Implied behaviour                                             | Off = current UI; no writes; membership; special marks; collapse; live updates |

## Out of scope

- Individual report UI (issue 56), beyond exporting shared helpers.
- Changing percent, weight, excuse, or class-average calculation.
- Editable z-scores; z-score on the Class average row.
- Histogram / raincloud z-score annotations.
- IPC, schema, or preload changes.

## Architectural approach

Keep everything in shared pure functions and the renderer. The gradebook payload already has every student’s percents. Compute column stats and per-student z-scores in the renderer from that payload.

Extract membership collection that mirrors today’s `classAverages` so the Class average mean and the z-score mean cannot diverge. Prefer a new `src/shared/class-z-scores.ts` (grades.ts is already large with mark-entry helpers) that:

1. Collects comparable percent lists per work / sub-category / category / course column.
2. Exposes mean (via existing `mean`), sample SD, and per-value z-score (`null` when n < 2 or SD = 0).
3. Exposes whether each scope type can offer a toggle.
4. Formats z-scores for display.

**Mandatory:** refactor `classAverages` in `ClassGradeTable.tsx` to use those shared comparable-percent lists (or the shared column mean). Do not keep a second copy of the membership filters.

Renderer state holds four booleans, initialised from storage for `classId`, written back on change. When a scope type becomes unavailable after a mark change, hide its z-scores even if storage still says on; do not show the toggle.

**Omit vs dash:** when a scope-type toggle is on but a particular column has fewer than two comparable percents, omit the z-score fragment for that column (do not show a dash). Show the dash empty state only when the column has sample stats (n ≥ 2) and the z-score is still undefined (zero SD, or this student has no comparable percent in that column).

## Affected systems

- Shared grade maths.
- Class grade table UI and CSS.
- README current status.

No database, main process, preload, or IPC.

## Affected files and modules

- `src/shared/class-z-scores.ts` + `src/shared/class-z-scores.test.ts` — membership, sample SD, z-score, format, toggle availability, full gradebook map.
- `src/renderer/z-score-toggles.ts` + `src/renderer/z-score-toggles.test.ts` — read/write four toggles for a class id via injectable `Storage`.
- `src/renderer/components/ClassGradeTable.tsx` — toggles, legend, pass z-scores into percent/summary/course cells; refactor `classAverages` onto the shared comparable-percent lists / means.
- `src/renderer/components/ClassGradeTable.css` — compact z-score and toolbar toggle styles.
- `README.md` — one current-status sentence.

## Data changes

None.

## IPC / contract changes

None.

## Renderer changes

- Toolbar: checkbox (or equivalent) for each available scope type, labelled clearly (Assessment z-scores, Category z-scores, Sub-category z-scores, Course z-score).
- Legend when any available toggle is on: z-score means standard deviations from the class mean for that scope.
- Percent column for assessments: when assessment toggle on and the work column has sample stats, show existing percent (or special code) plus formatted z-score (or dash). When the column has n < 2, leave the percent/code alone with no z-score fragment.
- Category / sub-category summary cells and course total: same rules when their toggles are on.
- Excused summaries stay “Excused” without a z-score.
- Special mark codes (`E`, `NHI`) stay visible. `NHI` (percent 0, counts toward the average) shows the code **and** the z-score when the toggle and column qualify. Exempt assessments that do not count toward the average get no z-score. Empty / unmarked cells get no z-score.

## Main-process and database changes

None.

## Testing strategy

- Shared tests: sample SD for n < 2 and n ≥ 2; z-score formula; zero SD → null; formatting; work membership excludes exempt; category membership uses student percents; toggle available iff any column of that type has n ≥ 2; mean matches `mean()` of the same list as class average would use.
- Storage tests: default all off; round-trip; invalid JSON falls back to defaults; per-class keys do not collide.
- `npm run check` before done.

## Migration and backwards compatibility

- Existing databases and IPC unchanged.
- First visit: all toggles off.
- Corrupt storage: treat as all off.

## Security considerations

- local-only computation; no new IPC surface.
- Storage holds only four booleans per class id, not student PII.

## Observability and analytics

None.

## Deployment considerations

None beyond the usual app release.

## Relevant architecture docs and ADRs

- `README.md` Architecture / Databases / current status.
- `.agents/skills/code-review/references/conventions.md`.

## Open questions

Resolved for runthrough in `decisions.md`:

1. Assessment z-score placement → beside the percent column.
2. Display format → signed one decimal place (e.g. `+1.2`, `0.0`, `−0.5`).
3. Persistence → `localStorage` keyed by class id.

## Assumptions

- “Enough students” for offering a scope-type toggle means at least one column of that type has ≥2 comparable percents.
- British English UI copy (z-score, sub-category).
