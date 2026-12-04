# Comment triage — optional z-scores

## Summary

- Address: initial 1, 3; frontend 2, 3, 4; general/testing 1 (done)
- Band-aid: none
- Defer: initial 2 (component test); frontend 1 / general 3 (`useMemo`)
- Ignore: frontend 5 (duplicate of initial 3); general 2 (duplicate of frontend 3, already fixed)

## Items

### 1. Toolbar alignment when no z-score toggles are offered

- **Source:** initial code-review finding #1
- **Severity:** S3 — Medium
- **Likelihood:** L1 — Probable
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Layout regression on classes without enough marks. Fixed with flex-end + `margin-right: auto`.

### 2. Missing component-level regression for toggle → cell wiring

- **Source:** initial code-review finding #2
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E2 — Moderate
- **Disposition:** defer
- **Rationale:** Shared maths and storage tests cover the main risk; no existing ClassGradeTable render harness.
- **Suggested follow-up:** Add a focused render test when a grade-table test pattern exists.

### 3. Legend not linked via `aria-describedby`

- **Source:** initial code-review finding #3 / frontend-review finding #5
- **Severity:** S4 — Low
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Cheap a11y win on the toggle group. Frontend finding #5 is the same issue after that fix.

### 4. Full z-score model recomputed on every table render

- **Source:** frontend-review finding #1
- **Severity:** S4 — Low (reported High; downgraded)
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** defer
- **Rationale:** The repo has no `useMemo` usage. Class averages already came from a full pass every render; project guidance is not to add `useMemo` by default. Severity was overstated without measured lag.
- **Suggested follow-up:** Profile a large class; introduce memoisation only if the team adopts that pattern project-wide.

### 5. `aria-label` on z-score spans hides the numeric value

- **Source:** frontend-review finding #2
- **Severity:** S3 — Medium
- **Likelihood:** L1 — Probable for assistive-technology users
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Screen readers must hear the formatted z-score. Fixed with a visually hidden label prefix and visible value text.

### 6. Side effect inside the `setZScoreToggles` updater

- **Source:** frontend-review finding #3
- **Severity:** S4 — Low
- **Likelihood:** L2 — Occasional (Strict Mode double invoke)
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Already touching this code; persist outside the updater.

### 7. Duplicated z-score percent markup in `MarkCells`

- **Source:** frontend-review finding #4
- **Severity:** S4 — Low
- **Likelihood:** L3 — Unlikely
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Already editing `PercentWithZScore` for a11y; reuse it from `MarkCells` with optional `markText`.

### 8. Missing regression test for floating-point sample SD epsilon

- **Source:** general+testing-review finding #1
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** The epsilon exists specifically because `simple-statistics` can return a tiny SD for identical ratios; that path needs a locked test.

### 9. `localStorage` write inside setState updater (re-reported)

- **Source:** general+testing-review finding #2
- **Severity:** S4 — Low
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** ignore
- **Rationale:** Duplicate of item 6; already fixed outside the updater.

### 10. Full z-score model recomputed every render (re-reported)

- **Source:** general+testing-review finding #3
- **Severity:** S4 — Low
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** defer
- **Rationale:** Duplicate of item 4; same disposition.
- **Suggested follow-up:** Same as item 4.
