# Decisions

## Stick inner chips, not only the wide `th`

Category and sub-category headers are wide colspan cells. Sticking the inner `.grade-header` chip with `width: max-content` and `left` inset keeps the name in the visible slice of that cell and releases it when the cell leaves the scrollport. That matches the “visible in the view frame while the group is on screen” requirement without scroll listeners.

## Prefer CSS sticky; allow focus state and height measurement

Accepted requirement 14 prefers CSS over scroll listeners for group labels. Active-work identity still needs a focused work id (CSS cannot match equal `data-work-id` values across input and `th`). Vertical multi-row sticky needs accurate `top` offsets; measuring thead rows with `ResizeObserver` is allowed because it is not a scroll-position listener.

## Name-first crowding

When the remaining visible width of a group is small, keep the name readable and allow action icons to clip. Controls stay in the DOM with accessible names; they are not removed as the only way to free space.

## Low open questions

1. **Thin sliver:** No separate minimum-width hide threshold. Natural sticky clipping is enough.
2. **Direct category works:** Category name plus active-work identity; no synthetic subcategory label.

## Runthrough approval

The human asked for `/runthrough-feature`, which runs plan → review → implement in one pass. After `plan-review.md` is written and any blocking review items are folded into the plan, treat the plan as approved for implementation on this branch.
