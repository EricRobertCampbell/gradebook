# Plan

Status: Done

Reviewed 2026-12-03. Approved 2026-12-03 for `/runthrough-feature` delivery after `plan-review.md`. Implementing from 2026-12-03. Done 2026-12-03.

Requirements: `.ai/requirements/grade-table-category-visibility.md` (issue #54).

## Objective

Keep category and sub-category names readable in the class grade table’s scroll viewport while their columns are on screen; keep header rows available while scrolling students vertically; keep the active piece of work identifiable while a raw mark field has focus.

## Scope

- Sticky category and sub-category header identity (name first) within each group’s colspan cell, inset clear of the sticky Student column.
- Vertical sticky `thead` rows inside `.grade-table-scroll`.
- Active-work identity for the work column whose raw mark field has focus.
- Prefer CSS for sticky positioning; allow a small focus-state and optional header-height measurement, not scroll-position listeners for group labels.
- Colocated CSS and minimal markup changes in `ClassGradeTable` only.

## Out of scope

- Pinning every work header for the whole horizontal session.
- Schema, IPC, grading maths, excuses, goals, or mark-entry behaviour changes.
- Student reports or any screen other than the class grade table.
- Redesigning the three-row header structure or the set of header actions.
- Auto-collapse of wide groups.

## Architectural approach

Renderer-only layout change in `ClassGradeTable`.

1. **Group labels.** Mark category and sub-category header cells with a shared class. Make the inner header chip `position: sticky` with `left` equal to the student column width CSS variable, `width: max-content`, and a thead-matching background. Restructure `HeaderLabel` slightly so the name is primary and actions can clip when the remaining group slice is narrow. Sticky constraint follows the parent `th`, so the chip leaves when the group scrolls away.

2. **Vertical headers.** Apply `position: sticky` to `thead th` with staggered `top` values from CSS variables on `.grade-table`. Refresh those variables from thead row heights via `ResizeObserver` when rows are present (not a scroll listener). Combine with existing left/right sticky on Student and Course corners and raise z-index so corners win.

3. **Active work.** Use capture-phase `focusin` / `focusout` on the table (or scroll wrapper). Read `data-work-id` only from a focused `input.grade-score-input` that carries that attribute; ignore goal fields and assessment buttons. Store `focusedWorkId`. Add `data-work-id` and an active class on the matching work header `th`. CSS sticks that work’s chip with the same left inset and a z-index below Student/Course corners but above body cells. Clear state when focus leaves raw mark fields, matching the existing row-highlight rule.

4. **Z-index ladder.** Document in CSS: body < sticky group/work chips < ordinary sticky thead cells < Student/Course corners (horizontal + vertical).

5. **Collapse and goals.** Re-measure thead row offsets when header layout changes (collapse/expand, goal columns). Prefer ResizeObserver on thead; if a state change does not reflow through the observer in practice, trigger measure after those updates.

No new packages. No main-process or shared contract changes.

## Affected systems

- Class grade table renderer (markup + CSS + small focus state)

## Affected files and modules

- `src/renderer/components/ClassGradeTable.tsx`
- `src/renderer/components/ClassGradeTable.css`
- Optional tiny helper next to the table or in the same file for parsing `focusedWorkId` from an event target, with a colocated unit test if extracted
- Plan artefacts under `.ai/plans/grade-table-category-visibility/`
- Requirements already at `.ai/requirements/grade-table-category-visibility.md`

## Data changes

None.

## IPC / contract changes

None.

## Renderer changes

- CSS variables: `--grade-table-student-width` (align with `.grade-table-student` min-width), header row top offsets.
- Sticky group chips; name-first `HeaderLabel` layout; overflow clipping for actions.
- Sticky thead cells with measured tops; opaque backgrounds; z-index scale.
- `focusedWorkId` state; active work header class; `data-work-id` on work headers.
- Keep drag-reorder, collapse, and header actions working.

## Main-process and database changes

None.

## Testing strategy

- `npm run check` (typecheck, lint, test).
- If a focus-id helper is extracted, cover it with Vitest beside the module.
- Manual / browser verification of acceptance criteria: wide category, wide subcategory, scroll past a group, vertical scroll, active mark focus, Student inset, crowded name-first behaviour.
- No new E2E framework.

## Migration and backwards compatibility

Visual-only. Existing gradebooks and marks unchanged.

## Security considerations

No new IPC or data exposure. Header buttons remain in-process UI only.

## Observability and analytics

None.

## Deployment considerations

Ordinary renderer change; no migration or feature flag.

## Relevant architecture docs and ADRs

- `README.md` architecture (renderer → preload → main); this change stays in the renderer.
- No ADRs present.

## Open questions

None blocking. Requirements Low items resolved as plan assumptions (see `decisions.md`).

## Assumptions

1. Thin-sliver groups use natural sticky clipping; no JS hide threshold.
2. Work hanging directly under a category needs no synthetic subcategory label.
3. Active-work identity follows raw-mark focus only, same as row highlight.
4. `/runthrough-feature` treats plan review + implementation as one approved delivery pass after a written `plan-review.md`.

## Revisions

### 2026-12-03 (implementation)

- Switched `border-collapse` to `separate` with `border-spacing: 0` so sticky thead cells behave reliably.
- Do not set `overflow: hidden` on group header `th`; clip on the sticky chip instead (hidden on the `th` prevented horizontal sticky).
- Give `.grade-table-scroll` a `max-height` so vertical sticky tops engage inside the table scroller rather than only on page scroll.
- Measure the live Student column width into `--grade-table-student-width` so sticky chips stay clear when names widen past the CSS min-width (follow-up from research findings).
