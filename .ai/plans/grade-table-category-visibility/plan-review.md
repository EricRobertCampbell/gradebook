# Plan Review

## Blocking Issues

None. Requirements are present, root cause is reproduced, and the approach stays in the renderer without inventing IPC or schema work.

## Important Issues

1. **Variable header height vs fixed CSS tops.** The plan relies on ResizeObserver to set sticky `top` variables. Implementation must re-measure when collapse toggles, goal columns appear, or structure editors change header content after reload—not only on first mount. Fold an explicit checklist note: observe thead (or the scroll container) and refresh after layout-affecting UI state changes if the observer alone misses them.

2. **`border-collapse: collapse` risk.** Findings mention sticky breakage on table cells. The plan sticks inner chips for group labels (good) but still sticks `thead th` for vertical pinning. If vertical sticky fails in Chromium/Electron during implementation, fall back to `border-collapse: separate; border-spacing: 0` and verify borders, or stick an inner full-cell wrapper. Record the chosen fallback in `verification.md` if used.

3. **Active-work when the work header is off-screen vertically.** Vertical sticky thead should keep work headers in view; if a work column is horizontally off to the left while its mark is focused, the active sticky chip must still appear at the student inset. Confirm the active chip uses the same `left` as group chips and a z-index above body cells.

## Generalization Opportunities

### Recommended

None. A shared “sticky table” abstraction would not pay for a single grade table.

### Not Recommended

- Do not introduce a scroll-sync JS library or canvas header overlay.
- Do not pin every work column for the whole session.
- Do not change Student / Course pin behaviour beyond coordinating z-index and inset.

## Questions

None remaining for planning. Thin-sliver and direct-under-category assumptions in `decisions.md` are acceptable.

## Suggested Changes

1. Add a checklist item to verify sticky behaviour after collapse/expand and after revealing a goal column.
2. In `plan.md` Renderer changes, state explicitly that focus tracking uses capture-phase focusin/focusout on the table (or scroll wrapper) and ignores non-raw-mark targets.
3. Give sticky chips an explicit z-index ladder in CSS comments so corner cells stay above group/work chips.

## Missing Tests

- No mount/layout test is expected (Medium threshold for sticky CSS is not met as a required unit test; behaviour is visual).
- If a `focusedWorkIdFromEvent`-style helper is extracted, add a small Vitest file—optional, Low if the logic stays inline and trivial.

## Positive Findings

- Correctly scoped to the renderer; matches architecture.
- Reuses existing `data-work-id` / raw-mark focus semantics from row highlight.
- Inner sticky chip approach matches the colspan visibility requirement cleanly.
- Out of scope matches the requirements file after accepted improvements.

## Recommendation

approve

Fold the important issues into the checklist and a short plan revision, then implement under `/runthrough-feature`.
