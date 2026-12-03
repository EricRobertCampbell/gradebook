# Checklist

## Renderer

- [x] Add CSS variables for student column width and thead row sticky offsets on `.grade-table` / `.grade-table-scroll`
- [x] Mark category and sub-category header cells; stick inner header chips with `left` inset clear of Student; opaque thead background
- [x] Restructure `HeaderLabel` so the name stays visible first and actions can clip when space is tight
- [x] Stick `thead th` vertically with staggered tops; keep Student / Course corners sticky on both axes with correct z-index
- [x] Measure thead row heights (ResizeObserver) to refresh top offset variables when header content changes (including after collapse/expand and revealing goal columns)
- [x] Track `focusedWorkId` from capture-phase raw mark focus; mark the active work header; stick its chip; clear when raw-mark focus ends
- [x] Put `data-work-id` on work header cells
- [x] Document z-index ladder in CSS (chips < thead < Student/Course corners)
- [x] Bound `.grade-table-scroll` height so vertical sticky engages; do not set `overflow: hidden` on group header `th` (clips sticky)

## Verification

- [x] `npm run check` passes
- [x] Manual: wide category name stays in view while scrolling its works; leaves when the group is gone
- [x] Manual: wide sub-category name behaves the same
- [x] Manual: vertical scroll keeps header rows visible
- [x] Manual: focused raw mark keeps work identity visible; Student inset remains clear
- [x] Manual: crowded sticky chip prefers the name over action icons
- [x] Manual: after collapse/expand and after revealing a goal column, sticky tops still align
- [x] Record commands and results in `verification.md`
