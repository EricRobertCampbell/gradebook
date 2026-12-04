# Decisions — optional z-scores

## Decision: branch name uses issue convention with cloud suffix

**Kind:** decision

Renamed from `cursor/optional-z-scores-requirements-2ed9` to `cursor/iss-86-optional-z-scores-2ed9` so the branch matches `cursor/iss-<issue>-<slug>` from `/implement-feature` while keeping the cloud agent `-2ed9` suffix. Closed requirements-only PR #87; implementation continues on PR #88.

## Decision: assessment z-score sits beside the percent

**Kind:** decision (runthrough; was requirements open question 1)

Alternatives: beside the raw mark, beside the percent, or both.

Chose beside the percent (and beside category / sub-category / course summary percents). The raw mark field stays the entry surface; putting a second number there risks crowding and accidental edits. “In addition to the raw score” is satisfied because the mark and percent remain visible.

## Decision: format as signed one decimal place

**Kind:** decision (runthrough; was requirements open question 2)

Alternatives: integer only, two decimals, `z = …` prefix.

Chose a compact signed value with one decimal place (`+1.2`, `0.0`, `−0.5`) using a Unicode minus. Matches the one-decimal percent style and fits the dense table. Accessible text can say “z-score” explicitly.

## Decision: remember toggles in localStorage per class id

**Kind:** decision (runthrough; was requirements open question 3)

Alternatives: session only; one global preference for all classes; per machine without class key.

Chose `localStorage` key including `classId` (four booleans). Survives reopen; classes can differ; injectable `Storage` mirrors `home-visit.ts` for tests. No main-process preference store needed.

## Decision: shared module `class-z-scores.ts` rather than growing `grades.ts`

**Kind:** decision

`grades.ts` already owns mark entry and percent formatting. Z-score column stats and gradebook maps are a separate concern that issue 56 will import. Keep mark helpers and z-score helpers in sibling shared modules; reuse `mean` and `workCountsTowardAverage` from `grades.ts`.

## Assumption: toggle offered when any column of that type has n ≥ 2

**Kind:** assumption (matches requirements edge case wording)

“Enough students” is evaluated per scope type by scanning that type’s columns. One well-populated work is enough to offer the assessment toggle; sparse columns still show no numeric z-score (and use dash / omit as appropriate).

## Decision: use `simple-statistics` sampleStandardDeviation

**Kind:** decision

Already a dependency via grade-distribution. Prefer calling `sampleStandardDeviation` for n ≥ 2 rather than hand-rolling, with a thin wrapper that returns `null` for n < 2.

## Decision: treat near-zero sample SD as zero

**Kind:** decision

Identical floating-point ratios (for example three copies of `0.4`) can yield a tiny non-zero sample SD from `simple-statistics`. Values with absolute SD ≤ `1e-12` are treated as zero so z-scores stay undefined and show the dash empty state.

## Decision: omit z-score UI when column n < 2; dash only when stats exist

**Kind:** decision (from plan review)

Under an active scope-type toggle, a column with fewer than two comparable percents shows no z-score fragment. The dash empty state is only for columns that have sample stats (n ≥ 2) but still no numeric z-score (zero SD, or this student not in the comparison set).

## Decision: show z-score beside NHI when it counts toward the average

**Kind:** decision (from plan review)

`NHI` remains the visible mark code. When the assessment toggle is on and the work column qualifies, append the z-score for percent 0. Do not append a z-score for exempt assessments that are excluded from the class average.
