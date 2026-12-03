# Verification

## Commands

```bash
npm run check
```

Result (2026-12-03): typecheck, lint, and Vitest all passed (208 tests).

## UI (browser fallback)

Seeded school year `2026-2027`, class `math-9` (Mathematics 9), category Tests → Unit exams with Exam 1–12, many students. App at `http://[::1]:5173/#/1/1`.

| Check                                                          | Result                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| Horizontal scroll keeps Tests / Unit exams beside Student      | Pass (after removing `overflow: hidden` from the group `th`) |
| Labels clear of Student column                                 | Pass                                                         |
| Vertical scroll inside `.grade-table-scroll` keeps header rows | Pass (after `max-height` on the scroll container)            |
| Focused Exam 10 mark activates work header                     | Pass                                                         |
| Student left / Course right pins                               | Pass                                                         |

Artefacts under `/opt/cursor/artifacts/`: `v2-A-hscroll-far-right.png`, `v2-B-vscroll-in-table.png`, `v2-D-exam10-focused.png`, `sticky-headers-v2-hscroll-vscroll.webm`.

## Notes

- First UI pass failed because `overflow: hidden` on `.grade-table-group-header` trapped sticky chips; fixed by clipping on the chip instead.
- Vertical sticky needed a bounded `.grade-table-scroll` height; page scroll alone does not engage `thead` sticky tops.
- Active-work outline can nudge header height by ~1–2px (cosmetic).
