# Requirements

Source: [GitHub issue #54 — Category is hidden](https://github.com/EricRobertCampbell/gradebook/issues/54)

## Objective

On the class grade table, keep each category and sub-category name visible in the scroll viewport while the teacher is looking at that group’s work columns, even when the group is wide enough to force horizontal scrolling. Also keep the header rows available while scrolling the student list vertically, and keep the active work identifiable while a mark in that column has focus.

## Background

The teacher records marks on the class page, in the Grades table (`ClassGradeTable`). The table has up to three header rows: categories, then sub-categories (and any work hanging directly under a category), then individual pieces of work. A category header is one cell that spans every column under that category (works, sub-category columns, the category summary, and any goal columns shown for those children). A sub-category header likewise spans every column under that sub-category.

The table sits in a horizontally scrollable frame (`.grade-table-scroll`). The student name column is pinned on the left. The course total, and the course goal when shown, are pinned on the right. Category and sub-category headers are ordinary table cells: they are not pinned, and their labels are centred in the full width of the spanned columns. The header rows are not pinned when the teacher scrolls down a long student list.

When a category or sub-category has many pieces of work, that header cell becomes much wider than the viewport. Scrolling sideways to reach later work moves the centred name out of view while work under that same group is still on screen. The teacher then sees marks and work titles without knowing which category or sub-category they belong to. Collapse can shrink a group, but that hides the work the teacher may need while entering marks. On a tall class, vertical scroll can also move the header rows away, so the teacher loses category, sub-category, and work titles while editing marks lower in the list. Row highlight (when present) can keep the student obvious while the work title for the focused mark still scrolls away horizontally.

This behaviour is only on the class grade table. Student reports and other pages do not use this multi-level mark grid.

## Root Cause

Reproduced with a layout matching `ClassGradeTable`: a scroll container (`overflow: auto`, constrained width), sticky Student and Course columns only, and category / sub-category headers as wide `colSpan` cells whose content is centred via `.grade-header` (`display: flex; align-items: center` in a column).

With ten work columns under one category (cell ≈ 1336px in the repro), scrolling so later exams are in view leaves an empty dark header band above those work titles: the centred “Tests” and “Unit exams” labels sit near the horizontal centre of the cell and leave the viewport (`scrollLeft=900` → both labels `in viewport=false`), while Exam 7–10 and the summary stay visible. Student and Course remain pinned.

The product code path is the same: category and sub-category `<th>` elements in `ClassGradeTable.tsx` use large `colSpan` values from `categoryHeaderSpan` / `subcategoryHeaderSpan`, render `HeaderLabel` inside `.grade-header`, and have no sticky positioning in `ClassGradeTable.css` (unlike `.grade-table-student` and `.grade-table-total`). Horizontal overflow therefore scrolls the group label away while its child columns remain in frame.

## Functional Requirements

1. **Requested.** When a category has so many child columns that the grade table scrolls horizontally, the teacher can still see that category’s name while viewing work (or other columns) that belong to that category.
2. **Requested.** The same is true for a sub-category with many pieces of work: its name stays visible while its work columns are in view.
3. **Implied.** While any part of a category’s columns is in the horizontal viewport, that category’s identifying name remains readable in the viewport (the “view frame” called for in the issue), not only somewhere on the full-width header cell off-screen.
4. **Implied.** While any part of a sub-category’s columns is in the horizontal viewport, that sub-category’s identifying name remains readable in the viewport.
5. **Implied.** When the teacher scrolls past a category or sub-category so none of its columns remain in view, that group’s name does not remain pinned as if it still applied to the columns now on screen.
6. **Implied.** The pinned student column and pinned course total (and course goal, when shown) keep their current sticky behaviour.
7. **Implied.** Category and sub-category summary columns, and work headers that are not the active work, continue to scroll with the table. This change does not pin every work title at all times.
8. **Implied.** Collapse and expand of categories and sub-categories continue to work. Visibility of the name must not depend on collapsing the group.
9. **Implied.** Category and sub-category header actions that already exist (edit, add, excuse, collapse, goal, and so on) remain usable; the name staying visible must not block those controls when they are in view.
10. **Requested.** While a raw mark field has focus, the teacher can still see which piece of work that field belongs to (the work header, or a compact work label) in the scroll viewport, even when that column would otherwise have scrolled horizontally out of easy view relative to the focused cell’s context. Related to row highlight: the student can stay obvious while the work identity must not be lost.
11. **Requested.** When the teacher scrolls the grade table vertically through a long student list, the grade-table header rows stay pinned so category, sub-category, and work titles remain available.
12. **Requested.** Sticky category and sub-category labels that would collide with the sticky student column are inset so they sit clearly to the right of Student and remain fully readable.
13. **Requested.** When a sticky category or sub-category label sits in a narrow remaining slice of its group, the name stays visible first; header action icons may clip or tuck until there is room, rather than the name being hidden again.
14. **Requested.** Prefer achieving sticky group-label behaviour with CSS that sticks the label within its own column group (and clears when that group leaves the viewport), so scroll behaviour stays in the browser rather than depending on custom scroll listeners, when that is sufficient.

## Non-functional Requirements

1. The fix applies on the existing class grade table without changing how marks are stored or calculated.
2. Horizontal scrolling of a wide table remains possible; the table must not become unusable on a typical desktop window width.
3. Category and sub-category names stay readable against the existing header styling (dark header, light text).
4. Keyboard and pointer use of header controls and mark entry must not regress.
5. Vertical sticky headers must not obscure student rows in a way that makes mark entry unusable; header height stays within the existing table chrome.

## Business Rules

1. A category name identifies the columns that belong to that category in the current expanded/collapsed layout.
2. A sub-category name identifies the columns that belong to that sub-category in the current expanded/collapsed layout.
3. Work that hangs directly under a category (no sub-category) is still part of that category’s span; the category name covers those columns as it does today.
4. The active work for horizontal work-identity is the piece of work whose raw mark field currently has focus.
5. When space is tight on a sticky group label, the group name takes priority over secondary header chrome (actions, and other non-name detail).

## Acceptance Criteria

1. With a category wide enough to require horizontal scrolling, scroll until a later work under that category is in view: the category name is still visible in the scroll viewport.
2. With a sub-category wide enough to require horizontal scrolling, scroll until a later work under that sub-category is in view: the sub-category name is still visible in the scroll viewport.
3. Scroll until no columns of that category remain in view: the previous category’s name is gone, and the name for the category now in view (if any) is what appears.
4. The same hand-off applies when scrolling from one wide sub-category into another.
5. Student remains pinned on the left and Course (and course goal when shown) remain pinned on the right while doing the above.
6. Collapsing a category or sub-category still hides its child columns; expanding restores them. Names remain visible for groups that are on screen whether or not the teacher uses collapse.
7. Header actions on a category or sub-category that is on screen can still be activated when there is room; when the visible slice is too narrow, the name remains and actions may be clipped or tucked.
8. Sticky category and sub-category names do not sit under or behind the Student column; they remain readable to its right.
9. With a long student list, scroll the table body vertically until early student rows leave the top of the frame: category, sub-category, and work header titles remain visible.
10. Focus a raw mark field, then scroll or arrange the table so that work identity would otherwise be unclear: the teacher can still tell which piece of work that field belongs to from a work header or compact work label in the viewport.
11. Blurring the raw mark field (or moving focus to a different work’s mark) ends the previous work’s active-work identity treatment and, when another raw mark has focus, applies it to that work instead.

## Edge Cases

1. A category with only a summary column (collapsed, or no children beyond the summary) is already narrow; its name stays visible without special scrolling behaviour.
2. A category with many direct works and no sub-categories: only the category name needs to stay in view above those works for group identity; an active mark still gets work identity per the active-work requirement.
3. Nested width: a wide category that contains several wide sub-categories. While scrolling within one sub-category, both that sub-category name and the parent category name stay identifiable in the viewport.
4. Goal columns under a category or sub-category count toward the group’s width; scrolling across them still keeps the group name visible while those columns are in view.
5. Multiple categories on one class: scrolling from the end of one category into the next must not leave the previous category’s name over the next category’s columns.
6. Drag-reorder of categories, category children, or sub-category works must still be possible after the visibility change.
7. Vertical sticky headers together with horizontally sticky Student / Course / group labels must remain usable: names stay readable, and mark cells are still reachable.
8. Focusing a goal field or a header control does not create an active-work identity; only a raw mark field does. See Assumptions.
9. On a narrow remaining slice of a category or sub-category, the name may be truncated with an accessible full name, but it must not disappear in favour of action icons.

## Out of Scope

1. Pinning every work column header for the whole horizontal scroll session, independent of mark focus.
2. Changing collapse defaults, auto-collapse, or requiring teachers to collapse wide groups.
3. Changing grading maths, weights, excuses, goals, or mark entry.
4. Applying this behaviour to student class reports or any screen other than the class grade table.
5. Redesigning the header action set or the three-row header structure itself.

## Suggested Improvements

None remaining. All previously listed suggestions were accepted on 2026-12-03 and moved into Functional Requirements as **Requested**.

## Open Questions

1. **Low.** When only a thin sliver of a category remains at the left or right edge of the viewport, should the name still attempt to show (and possibly overflow that sliver), or may it hide once the visible width of the group falls below a small threshold? Accepted requirement 13 says the name wins over actions when crowded; it does not settle a minimum visible-width cut-off.
2. **Low.** Confirm that work hanging directly under a category (no sub-category row cell above those works) needs no extra label beyond the category name staying in view (aside from active-work identity when a mark in that work is focused).

## Assumptions

1. “Visible in the view frame” means the name is readable inside the grade table’s scroll viewport while that group’s columns are on screen, not merely present in the DOM for the full-width cell.
2. Collapse is a useful shrink tool but not an acceptable substitute for this requirement; teachers must be able to keep many works expanded and still know which group they are in.
3. Non-binding suggestion from the issue wording (“ideally visible in the view frame”): treat staying in the viewport while the group is on screen as the intended outcome, not an optional nice-to-have.
4. No change to the set of pinned edge columns (Student left; Course / course goal right) is required beyond coordinating with category / sub-category visibility.
5. Accepted from the former open question on sticky chrome: the category / sub-category **name** is what must stay visible; the full `HeaderLabel` (weight, notes, and every action) need not remain sticky when space is tight. Actions remain required when there is room (Functional Requirements 9 and 13).
6. Active-work identity applies only while a raw mark field has focus, matching the existing row-highlight focus rule for raw marks.
7. A compact work label is an acceptable form of active-work identity if the full work header cannot stay in view; the teacher must still be able to name the piece of work.

## Change log

- **2026-12-03.** Human accepted all Suggested Improvements. Moved them into Functional Requirements as **Requested** (active-work identity, vertical sticky headers, inset clear of Student, name-first when crowded, CSS-first sticky group labels). Updated Objective, Background, Acceptance Criteria, Edge Cases, Out of Scope, Business Rules, Non-functional Requirements, and Assumptions. Cleared Suggested Improvements. Resolved the Medium open question on full `HeaderLabel` vs name via Assumption 5.
