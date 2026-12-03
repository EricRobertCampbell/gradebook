# Plan Review

## Blocking Issues

None.

## Important Issues

1. **Partial load titles.** The plan should state what the title helper emits when only the student is loaded, or when class/year are still null (error and loading paths). Prefer omitting missing segments rather than printing the word “undefined”, and still set a useful title when only the student name is known so a premature print is identifiable.

2. **Error wrapper vs `ErrorDisplay` API.** Wrapping `ErrorDisplay` in a `no-print` element on this page is fine; do not change the shared component’s default for all pages unless the checklist explicitly expands scope. The plan implies a local wrapper — keep that explicit in implementation so other screens are untouched.

## Generalization Opportunities

### Recommended

None beyond the plan’s shared `.no-print` hardening, which already generalises the fix for future print UIs at low cost.

### Not Recommended

- A print-framework or dedicated print route for one page.
- Introducing jsdom/Playwright solely for this regression.

## Questions

None that should block implementation. Title segment rules above are an implementation detail the plan can absorb without a product call.

## Suggested Changes

1. In `plan.md` / checklist, note: document-title helper joins only defined segments (student display name, class display name, school year name).
2. Keep `no-print` on the report page’s error wrapper only; do not add `no-print` inside `ErrorDisplay.tsx` globally.

## Missing Tests

- Document-title cases: full identity; student only; empty/missing pieces.
- Cascade/contract regression as planned — treat as required (Medium if omitted: the original bug is exactly an untested CSS cascade miss).

## Positive Findings

- Root cause matches the code and the requirements Root Cause section.
- Renderer-only scope respects process boundaries.
- Belt-and-braces (page CSS + shared higher-specificity `body .no-print`) matches the accepted technical improvements.
- Node-based regression fits the existing Vitest setup.
- Audit of `window.print()` callers correctly collapses to a single page.

## Recommendation

approve
