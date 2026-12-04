# Checklist

## Shared

- [x] Add `src/shared/class-z-scores.ts` with sample SD, z-score, format, comparable percent collection matching class averages, per-column stats, gradebook z-score map, and scope-type toggle availability.
- [x] Cover helpers in `src/shared/class-z-scores.test.ts` (n < 2 omit path, zero SD → null, NHI/exempt/excused membership, toggle availability, formatting, mean equals shared column mean / class average).

## Renderer

- [x] Add `src/renderer/z-score-toggles.ts` (+ test) for reading/writing four toggles per class id via injectable `Storage`.
- [x] Add toolbar toggles in `ClassGradeTable` for available scope types only; persist on change; initialise from storage for `classId`.
- [x] Refactor `classAverages` to use the shared comparable-percent lists or means.
- [x] Show z-scores beside assessment percents, category/sub-category summaries, and course total when the matching toggle is on, the scope type is available, and the column has sample stats (n ≥ 2).
- [x] Omit the z-score fragment when the column has n < 2; show dash when n ≥ 2 but the z-score is null; keep `NHI`/`E` codes and Excused labels; show z-score beside `NHI` when it counts toward the average.
- [x] Add legend / accessible description when any toggle is on.
- [x] Style toggles and compact z-score text in `ClassGradeTable.css`.

## Documentation

- [x] Update `README.md` current status for optional z-score toggles on the class grade table.

## Verification

- [x] Run `npm run check`.
- [x] Record verification notes in `verification.md`.
