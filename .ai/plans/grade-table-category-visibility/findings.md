# Findings

Research for [grade-table-category-visibility requirements](../../requirements/grade-table-category-visibility.md) (GitHub issue #54). No application code was changed while gathering these notes. Branch context: `cursor/iss-54-category-visibility-74e6` / PR #83 (requirements only on the branch so far).

## Relevant files and line references

| Path                                                   | Role                                                                  |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| `src/renderer/components/ClassGradeTable.tsx`          | Multi-row `thead`, `HeaderLabel`, collapse, spans, mark cells         |
| `src/renderer/components/ClassGradeTable.css`          | Scrollport, sticky Student/Course, centred headers, row highlight     |
| `src/renderer/ClassPage.tsx`                           | Hosts the table; no overflow wrapper around it                        |
| `src/renderer/ClassPage.css`                           | Heading / section spacing only; no overflow                           |
| `src/renderer/App.tsx` / `App.css`                     | Class route uses `panel panel--wide` (`max-width: none`); no overflow |
| `src/renderer/styles.css`                              | Design tokens; `overflow: hidden` only on `.visually-hidden`          |
| `src/renderer/grade-mark-navigation.ts` (+ `.test.ts`) | Arrow/Enter mark grid; reads `data-student-id` / `data-work-id`       |
| `src/renderer/sortable.ts`                             | `draggable` on header cells; ignores drag from `button, a, input…`    |
| `.agents/skills/code-review/references/conventions.md` | Colocated CSS, British English, `Array<T>`, no `as`, `? : null`       |
| `.agents/skills/code-review/references/frontend.md`    | Renderer patterns; no new deps without need                           |
| `.ai/requirements/grade-table-category-visibility.md`  | Accepted scope (sticky groups, vertical thead, active work)           |

No `readme/adr/` or `readme/architecture/` directories for this area.

### ClassGradeTable.tsx — header structure

- Scroll shell: `.grade-table-wrap` → `.grade-table-scroll` → `table.grade-table` (`154–176`).
- Header row count: `headerRows = 1 + subcategory? + work?` (`87–97`).
- **Category row** (`178–273`): Student `th` with `rowSpan={headerRows}` (`179–181`); per category a spanning `th` (`189–250`) with `colSpan={categoryHeaderSpan(...)}` (`191–196`), optional separate category `GoalHeader` **outside** that span (`251`), then Course + optional course goal (`255–272`).
- **Sub-category row** (`274–311` → `CategorySubheaders` `437–556`): for each expanded category, ordered children — direct works as `grade-table-work` with `colSpan={2}` and `rowSpan={subcategoryRowSpan}` (`474–498`); sub-categories as spanning `th` with `colSpan={subcategoryHeaderSpan(...)}` (`510–546`); trailing “Unit” summary (`551–553`). Category/sub-category goals are sibling cells, not inside the group `colSpan`.
- **Work row** (`312–376`): only works under expanded sub-categories; each work `th.grade-table-work` `colSpan={2}` (`335–364`) plus `%` summary (`368–370`). Direct-under-category works do **not** appear again here (already in the sub-category row with `rowSpan`).
- `HeaderLabel` (`566–671`): `.grade-header` → `.grade-header-title` (collapse, **name `<span>`**, edit, optional graph/add/excuse/goal) then optional description/detail and weight. Name is not structurally separated from actions for clipping priority.
- Collapse: category (`233–248`, `1537–1542`); subcategory (`534–544`, `1544–1549`). `canCollapse*` requires more than one child (`1529–1535`).
- Spans: `categoryHeaderSpan` / `subcategoryHeaderSpan` (`1558–1588`) count child cells + summary; work cells are 2 or 3 when a work goal is visible (`1604–1606`). Goal columns under children enlarge the group width (edge case 4).

### ClassGradeTable.tsx — focus / work identity hooks

- Raw mark input (`1210–1222`): `className="grade-score-input"`, `data-student-id`, **`data-work-id={work.id}`**, `onKeyDown={handleGradeMarkKeyDown}`.
- Goal input (`1329–1342`): same `grade-score-input` class but **no** `data-work-id` / `data-student-id`.
- Work header `<th>` elements have **no** `data-work-id` today.

### ClassGradeTable.css — sticky, overflow, highlight

- `.grade-table-scroll` (`43–48`): `overflow: auto`; **no `max-height`**.
- `.grade-table` (`50–56`): `width: max-content; min-width: 100%; border-collapse: collapse`.
- Student pin (`90–96`): `position: sticky; left: 0; z-index: 2; min-width: 8.5rem; text-align: left`.
- Course / goal pin (`224–238`): `position: sticky; right: 0; z-index: 2`; Course shifts to `right: 4.6rem` when followed by a goal column (`:has(+ .grade-table-goal)`).
- Thead corner elevation (`240–244`): student/total/goal in thead `z-index: 3`.
- `.grade-header` (`138–143`): column flex, **`align-items: center`** (centres label in full colspan width).
- Work min width (`214–216`): `7.2rem`; summary/total/goal `3.8rem` (`218–222`); mark cells `3.6rem` (`265–267`).
- Row highlight (`287–308`): `tr:has(input.grade-score-input[data-work-id]:focus)` paints row cells; comment documents that goal fields lack `data-work-id`.

### Layout parents and overflow

- Class page (`ClassPage.tsx` `113–135`): section heading + `ClassGradeTable`; `ClassPage.css` has no overflow.
- App wide panel (`App.css` `37–45`, `App.tsx` `38–45`): class path matches `isWidePanelPath`; panel has padding, not overflow.
- Document: `styles.css` does not create a page-level scrollport that would trap the table differently from the window. The **only** intentional scroll container for the grade grid is `.grade-table-scroll`.

## Current sticky behaviour

1. **Horizontal:** Student sticks at `left: 0`; Course (and course goal) stick at `right`. These already work under `border-collapse: collapse` in the Electron/Chromium stack this app uses.
2. **Category / sub-category:** Not sticky. Labels are centred in wide `colSpan` cells and scroll away with horizontal overflow.
3. **Work headers:** Not sticky (and must not all be pinned — out of scope / FR 7).
4. **Vertical:** `thead` is not sticky. Because `.grade-table-scroll` has no height constraint, a long student list grows the page; vertical scrolling is typically **window/document** scroll, while horizontal overflow is on `.grade-table-scroll`.

## Why category labels disappear (root cause — confirmed)

Matches the requirements Root Cause and product code:

1. Category/sub-category `<th>` uses a large `colSpan` from `categoryHeaderSpan` / `subcategoryHeaderSpan`.
2. Content is `HeaderLabel` → `.grade-header` with centred flex alignment.
3. No sticky rules on those headers (unlike `.grade-table-student` / `.grade-table-total`).
4. Scrolling sideways keeps later work columns in the scrollport, but the centred name (near the horizontal centre of the full cell) leaves the viewport. Student/Course remain pinned. Collapse would shrink the group but hides work columns teachers still need (FR 8 / Assumption 2).

## Work-mark focus detection today

| Mechanism                         | Behaviour                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `data-work-id` on raw mark inputs | Identifies work for navigation and for CSS `:has(...)`                                                         |
| Goal inputs                       | Same visual input class; **no** `data-work-id` → no row highlight, no active-work                              |
| Row highlight                     | Pure CSS `:has(input.grade-score-input[data-work-id]:focus)` on the `tr`                                       |
| Keyboard nav                      | `grade-mark-navigation.ts` queries `input.grade-score-input` and focuses by `data-student-id` + `data-work-id` |

There is **no** column/header highlight and no active-work treatment today. Matching “header whose work id equals focused input’s work id” cannot be expressed as one static CSS rule (dynamic id equality across the tree). Light focus-state JS (or a class on the matching work `th`) is required for FR 10; group sticky labels can stay CSS-first (FR 14).

## Feasible CSS / UI approaches

### (a) Sticky label within the colspan cell (category / sub-category)

**Preferred pattern (FR 14):** stick an **inner** element inside the group `th`, not the `th` itself:

```css
/* conceptual */
.grade-header--sticky-group {
  position: sticky;
  left: var(--grade-table-student-width, 8.5rem);
  width: max-content;
  max-width: 100%;
  background: var(--colour-secondary); /* opaque; avoid body bleed-through */
  z-index: /* below corner pins, above ordinary header cells */;
}
```

- Sticky is constrained by the parent `th`: while any part of the group’s columns remains in the horizontal scrollport, the label can sit at `left`; when the cell leaves, the label leaves with it (FR 3–5, AC 3–4). Nested category + sub-category both sticky independently satisfies edge case 3.
- Change alignment from full-cell centre to a start-aligned sticky chip (or stick `.grade-header` with `align-self` / `width: max-content`) so the name is not parked at the mathematical centre of a 1000px+ cell.
- **Inset (FR 12):** `left` must clear the sticky Student column. Today Student is `min-width: 8.5rem` (`ClassGradeTable.css` `94`) but can grow with long names + report icons. Prefer a shared CSS variable (default `8.5rem`); if names routinely exceed that, measure the student column once (ResizeObserver) and set the variable — do not rely on scroll listeners for sticking.
- **Name-first when crowded (FR 13 / Assumption 5):** split `.grade-header-title` into name vs actions; `flex-shrink: 0` on the name; allow actions to clip via `overflow: hidden` on the actions group or the sticky chip. Keep controls in the DOM with `aria-label`s. Optional `title` / visually accessible full name when truncating (edge case 9).
- Apply the sticky treatment to category and sub-category headers only; work headers used as category-row children stay ordinary unless they are the active work (see c).

### (b) Vertical sticky thead

**Prerequisite:** sticky `top` is resolved against the nearest scrollport. `.grade-table-scroll` already has `overflow: auto`, so it **is** that scrollport for descendants. Without a **max-height** (or similar), the box grows with the table; window scroll moves the whole scrollport off-screen and a `thead { top: 0 }` stick inside it never helps the teacher. CSS also cannot pair `overflow-x: auto` with `overflow-y: visible` (the visible axis is forced to auto).

**Implication for planning:** satisfying FR 11 / AC 9 almost certainly means giving `.grade-table-scroll` a viewport-relative max height (for example `max-height: calc(100vh - <chrome>)`) so **both** axes scroll inside that frame. Then:

- Stick each `thead th` with `top` (row 1: `0`; row 2/3: cumulative previous header row heights).
- Corner cells already combine `left`/`right` sticky; add matching `top` and keep `z-index` above body and above group chips.
- Header row heights vary (notes, actions, collapse). Fixed rem guesses are fragile; CSS variables on `.grade-table` refreshed by measuring thead rows (ResizeObserver) keep stickiness in CSS while offsets stay accurate.
- Fallback if `border-collapse: collapse` misbehaves with sticky `th`: `border-collapse: separate; border-spacing: 0`, or stick an inner wrapper in every header cell (same pattern as (a)).

Non-functional: sticky header stack must not make mark entry unusable (NFR 5); keep height to existing chrome.

### (c) Active-work identity

1. Add `data-work-id={work.id}` on work header `th`s (both subcategory-row direct works and work-row works) for targeting.
2. On focusin/focusout within the table (or mark inputs), set React state / a class when the event target is `input.grade-score-input[data-work-id]`; clear when focus moves to a goal field, button, or outside. Align with row-highlight rule and Assumption 6 / edge case 8.
3. Mark the matching work `th` with e.g. `grade-table-work--active`.
4. CSS: emphasise that header (background / underline) and optionally `position: sticky; left: var(--grade-table-student-width)` on an inner chip so identity survives horizontal scroll after focus. Compact name-only chip is acceptable (Assumption 7). Do **not** pin all work headers (out of scope 1).
5. Vertical sticky thead already keeps the active work’s header row on screen while scrolling students; horizontal sticky-on-active covers the “scrolled the column away while focus remains” case.

## Known CSS pitfalls (sticky + tables)

| Pitfall                                     | Relevance here                                                                                                                                                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `border-collapse: collapse` + sticky cells  | Historically buggy; **left/right sticky already used successfully** on this table. Prefer sticky **inner** content for wide group labels; be ready to switch to `separate` + `spacing: 0` if vertical sticky on `th` paints wrong. |
| Overflow ancestor traps sticky              | Only `.grade-table-scroll` should clip. ClassPage/App must not gain an intermediate `overflow: hidden/auto`.                                                                                                                       |
| `overflow-x` / `overflow-y` pairing         | Cannot make the wrapper horizontally scrollable and vertically “pass through” to the window. Height-constrain the scrollport for vertical sticky.                                                                                  |
| Missing opaque background on sticky chips   | Body marks show through dark header chips without `background` matching thead.                                                                                                                                                     |
| Student `min-width: 8.5rem` vs actual width | Under-inset leaves labels under Student (violates FR 12 / AC 8).                                                                                                                                                                   |
| Z-index stacking                            | Need clear order: thead corners (H+V sticky) > active-work / group sticky chips > other thead cells > body (student/total already 2–3).                                                                                            |
| Right-pinned Course                         | Group labels use `left` inset only; as a group exits leftward, sticky constraint of the `th` should pull the chip away before it falsely labels the next category (AC 3–5).                                                        |
| Drag-reorder                                | `sortableListProps` sets `draggable` on the `th`; sticky inner chips and overflow clipping must not break drops or block buttons (`sortable.ts` already skips interactive drag sources).                                           |
| Multi-row `top` offsets                     | Wrong tops stack headers on top of each other or leave gaps; measure or derive from collapse state (`showSubcategoryRow` / `showWorkRow`).                                                                                         |

## Testing approach that fits this repo

- Vitest is **`environment: "node"`**, `include: ["src/**/*.test.ts"]` (`vitest.config.ts`). No Testing Library, no jsdom/happy-dom, no Playwright in `package.json`. Renderer components are **not** mounted in tests.
- Existing related coverage: `grade-mark-navigation.test.ts` — pure position helpers only. **No** `ClassGradeTable` tests.
- Fit for this change:
  - Extract small pure helpers if introduced (e.g. parse focused work id from an event target, compute sticky top offsets from measured heights) and unit-test those beside the module.
  - Keep layout/sticky verification as **manual / Electron or browser UI** against acceptance criteria (wide category, wide subcategory, scroll past group, vertical scroll with constrained scrollport, focus mark → work identity, blur/change work, inset clear of Student, crowded name-first, collapse/expand, drag-reorder).
  - Run `npm run check` (typecheck, lint, test). Do not add Playwright for this feature unless the repo later adopts it.

## Constraints and risks

- **Renderer-only:** no schema, IPC, Drizzle, or grading maths (NFR 1; out of scope 3–4).
- **Scope larger than issue title:** vertical sticky + active-work are accepted Requested items, not optional polish.
- **Scrollport height change** alters class-page scrolling UX (page scroll vs table frame). Necessary for vertical sticky; choose chrome offset carefully for app bar / heading / toolbar.
- **Variable header height** makes naive `top` values wrong after collapse, notes, or goal buttons.
- **Student column growth** vs fixed `8.5rem` inset.
- **Nested sticky** (category + subcategory + active work + Student) needs deliberate z-index and backgrounds.
- Conventions: colocate CSS in `ClassGradeTable.css`; British English in comments/UI; named exports; `condition ? <Node /> : null`; no new `as` assertions; prefer existing CSS variables (`--colour-secondary`, `--paper-light`, etc.).

## Open questions (Low) — recommended assumptions

1. **Thin sliver visibility:** Do **not** add a JS minimum-width cut-off. Let sticky + `overflow: hidden` on the chip/cell clip naturally; when the group `th` leaves the scrollport, the name leaves with it. Name still wins over actions while any room remains (FR 13).
2. **Direct-under-category works:** No synthetic sub-category label. Category sticky name covers those columns; active-work identity covers the focused work header/chip (Business Rule 3 / Open Question 2).

## Reusable patterns to extend

- Sticky column pattern already in `.grade-table-student` / `.grade-table-total` (z-index, opaque backgrounds, `:has` for course+goal spacing).
- Focus gating via `data-work-id` presence (row highlight comment at CSS `287–290`) — reuse the same rule for active-work JS.
- `HeaderLabel` as the single place to restructure name vs actions for FR 13.
- `sortableListProps` + interactive-source guard — preserve when wrapping sticky chips.

## Out of scope reminders (do not plan)

- Pinning every work header for the whole horizontal session.
- Auto-collapse / changing collapse defaults.
- Student reports or other pages.
- Redesigning the three-row header or the action set.
