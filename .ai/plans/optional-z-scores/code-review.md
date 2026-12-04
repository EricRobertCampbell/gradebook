# Code review — optional z-scores

Reviews run: general-review, frontend-review, testing-review.  
Reviews skipped: backend-review, ipc-review (no main/preload/drizzle/IPC changes); security-review (no new IPC, import/export, or student PII storage — only four boolean display preferences in `localStorage`).

## Findings

### 1. Toolbar alignment when no z-score toggles are offered

- **Severity:** Medium
- **Location:** `src/renderer/components/ClassGradeTable.css` (toolbar)
- **Problem:** Switching the toolbar to `justify-content: space-between` moved “Add category” left when `ZScoreToggleControls` rendered nothing.
- **Impact:** Visible layout regression on classes without enough marks for any z-score toggle.
- **Recommendation:** Keep `justify-content: flex-end` and use `margin-right: auto` on the toggle group.
- **Status:** Addressed in follow-up commit.

### 2. Missing component-level regression for toggle → cell wiring

- **Severity:** Medium
- **Location:** `ClassGradeTable.tsx` / tests
- **Problem:** Shared maths and storage are tested; there is no renderer test that a checked assessment toggle with sample stats renders a z-score fragment beside the percent.
- **Impact:** A future markup refactor could drop the fragment without failing unit tests.
- **Recommendation:** Add a focused render test when a grade-table test harness exists; until then rely on shared model tests and manual verification.
- **Status:** Deferred (see comment-triage).

### 3. Legend not referenced from the toggle group

- **Severity:** Low
- **Location:** `ClassGradeTable.tsx` legend + `ZScoreToggleControls`
- **Problem:** The legend has an id but checkboxes do not use `aria-describedby`.
- **Impact:** Assistive technology users may miss the definition unless they find the legend text in reading order.
- **Recommendation:** Point the group or each checkbox at the legend id when the legend is visible.
- **Status:** Addressed in follow-up commit (`aria-describedby` on the toggle group).

## Counts

- Critical: 0
- High: 0
- Medium: 2 (findings 1–2)
- Low: 1 (finding 3)
- Blocking: none remaining (1 and 3 fixed; 2 deferred)

## Frontend-review follow-up ([Frontend review z-scores](bc-e10cfe6b-663c-5d27-8f32-7400847e0d64))

| Reported                            | Disposition                                                  |
| ----------------------------------- | ------------------------------------------------------------ |
| 1. Rememo `buildClassZScoreModel`   | Deferred (no project `useMemo` pattern; severity downgraded) |
| 2. `aria-label` hides z-score value | Addressed (visually hidden prefix + visible value)           |
| 3. Persist inside setState updater  | Addressed                                                    |
| 4. Duplicate MarkCells markup       | Addressed (`PercentWithZScore` + `markText`)                 |
| 5. Legend `aria-describedby`        | Already addressed; duplicate of initial finding 3            |
