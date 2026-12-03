# Plan Review

## Blocking Issues

None. Requirements are closed; the plan stays in renderer + shared helpers; contribution maths matches existing nested averages; both surfaces and the print option are covered.

## Important Issues

1. **Contribution denominator must match `weightedAverage` exactly.** A subcategory with `percent === null` (excused or no countable children) must drop out of the category sibling sum even if its structure weight is positive. The checklist states this; implementers must assert it with a fixture where an excused subcategory would otherwise steal weight.

2. **Do not reuse `cutoffItemStyle` for fills.** Findings say this; the checklist’s colour helper must be the only fill path. A regression would paint “failing” marks in error red and fight category colour.

3. **Histogram/raincloud callers of `referenceMarkLines` must stay byte-stable in behaviour.** Prefer a new exported helper over changing the existing function’s default return. If the existing function gains an optional parameter, tests must prove Average is absent when the parameter is omitted.

## Generalization Opportunities

### Recommended

- Optional small generalisation of jitter to accept a sort key (or parallel `pointCloudJitter`) so raincloud and point cloud share the group-and-spread algorithm. Low cost; avoids forking the offset maths.

### Not Recommended

- A chart registry or shared ECharts option factory for histogram, raincloud, and point cloud. Series shapes differ; shared annotation/style helpers are enough.
- Persisting print preference in SQLite or settings. Requirements only ask for an option; session default-on is enough.
- New IPC for contributions. Data is already on the page.

## Questions

None that block implementation. Symbol size constants and palette tokens are implementation detail under `decisions.md`.

## Suggested Changes

- In `checklist.md`, add an explicit test: excused subcategory does not consume category sibling weight.
- Prefer a **new** reference-line helper name for the point cloud rather than overloading `referenceMarkLines`, unless the optional-parameter path is tested as above.
- State in the panel aria-label / visible title that this is the student’s mark point cloud (not a class distribution), so it is distinct from the histogram/raincloud pair below it on student class data.

## Missing Tests

- Excused subcategory / category weight exclusion (Medium if omitted — can silently wrong-size every point).
- Contribution sum ≈ 1 for a mixed structure (Medium).
- `referenceMarkLines` / new helper: Average omitted for distribution charts (Medium if the shared function is changed).
- Print toggle itself needs no automated DOM test in this repo’s harness; manual note in `verification.md` is enough.

## Positive Findings

- Correctly avoids IPC/schema.
- Reuses raincloud axis pinning and ECharts lifecycle patterns.
- Keeps the point cloud out of `GradeDistributionPanel`.
- Print option scoped to the individual report only.
- Requirements table maps every requested item.

## Recommendation

approve

After the checklist test for excused-subcategory weight and the named point-cloud reference-line helper are reflected in the plan artefacts, implementation can proceed.
