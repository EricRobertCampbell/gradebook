# Comment triage — optional z-scores

Source: `.ai/plans/optional-z-scores/code-review.md`

| ID  | Summary                                    | Severity | Likelihood | Effort | Disposition        |
| --- | ------------------------------------------ | -------- | ---------- | ------ | ------------------ |
| 1   | Toolbar alignment without z-score toggles  | S3       | L1         | E1     | **address** (done) |
| 2   | No component test for toggle → cell wiring | S3       | L2         | E2     | **defer**          |
| 3   | Legend not linked via `aria-describedby`   | S4       | L2         | E1     | **address** (done) |

## Notes

- Finding 1 fixed with flex-end + `margin-right: auto` on the toggle group.
- Finding 3 fixed by associating the toggle group with the legend id when any toggle is on.
- Finding 2 deferred: shared model and storage tests cover the behaviour risk; a ClassGradeTable render harness is out of scope for this change.
