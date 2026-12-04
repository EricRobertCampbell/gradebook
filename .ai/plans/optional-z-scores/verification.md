# Verification — optional z-scores

## Automated

- `npm run check` (typecheck, lint, Vitest) — passed on 4 December 2026.
- Focused: `src/shared/class-z-scores.test.ts`, `src/renderer/z-score-toggles.test.ts`.

## Manual / UI

Not exercised in Electron or the browser in this runthrough. Remaining manual checks for a human:

- Open a class with ≥2 countable marks on a work; enable Assessment z-scores; confirm percent and z-score both show; mark entry still works.
- Enable category / sub-category / course toggles independently; confirm remembered after leaving and reopening the class.
- With only one comparable mark on every column of a scope type, that toggle is hidden.
- Identical percents show an em dash for the z-score, not a numeric value.
- NHI shows the code and a z-score when the assessment toggle and column qualify.
