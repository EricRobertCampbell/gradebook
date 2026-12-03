# Plan Review

## Blocking Issues

1. **IPC byte payload is underspecified relative to existing patterns.** Whole-database import does not send file bytes over Electron IPC (main opens the dialog). Student import needs bytes (or a main-side session) because the renderer drives mapping. The plan mentions `Uint8Array or number[]` vaguely. Without a concrete encoding that Zod can validate on both Electron IPC and the development HTTP API, implementers may ship an unvalidated buffer or a contract that fails structured clone. **Fix in plan:** require a single documented encoding (prefer `z.array(z.number().int().min(0).max(255))` or a base64 string in the shared Zod schema for IPC, with HTTP still accepting raw bytes and converting at the handler edge), and state the max accepted size.

## Important Issues

1. **Skip-when-unmatched behaviour is only implicit.** Requirements say skip when a row matches. The plan’s empty-email decision says “no match”, but does not state that unmatched rows under “skip” still create students. That is the usual and useful behaviour; spell it out in `plan.md` / `decisions.md` so implementation does not skip every row without email.
2. **Electron file dialog vs renderer `<input>`.** The plan defaults to renderer file input only. That is fine and simpler, but `findings.md` emphasises the Database dual path. Record explicitly that skipping `dialog.showOpenDialog` for this feature is intentional so reviewers do not treat it as an omission.
3. **“Show imported” filter for class context.** Checklist covers StudentsPanel filter; class settings shows enrolments, not the global list. Clarify that class-context success refreshes the enrolled list (and may briefly highlight new enrolments) rather than reusing the StudentsPanel filter.
4. **Mapped-but-empty optional fields on update.** Decision covers *unmapped* fields (leave unchanged). A mapped email/notes/preferred column with an empty cell should clear the stored value (teacher mapped the column). State that so it is not conflated with unmapped.
5. **README scope.** Brief note is enough; avoid documenting internal IPC channel names as a public API.

## Generalization Opportunities

### Recommended

- None. Reusing `createStudent` / `updateStudent` / `addStudentToClass` and the existing modal primitives is the right level of reuse.

### Not Recommended

- Do not build a generic “import any entity from spreadsheet” framework.
- Do not add a long-lived import session store in main unless byte size forces it later.
- Do not pull Excel/CSV parsers into the renderer “for flexibility”.

## Questions

- None that should block after the encoding and skip-unmatched clarifications above.

## Suggested Changes

1. Amend `plan.md` IPC section with a concrete byte encoding + size cap, and HTTP conversion note.
2. Amend `decisions.md`: unmatched + skip ⇒ create; mapped empty optional on update ⇒ clear; renderer file input is intentional (no Electron open dialog in v1).
3. Amend checklist: class-context refresh/highlight; IPC contract test for preview/apply schemas.
4. Re-state apply field merge rules in `plan.md` Main-process section.

## Missing Tests

- IPC/Zod contract parse tests for preview and apply inputs (especially contents encoding) — Medium if omitted, because invalid buffers are a likely integration bug.
- Case-insensitive email and name matching examples.
- Mapped empty optional clears on update; unmapped optional preserves on update.
- Skip action with no match creates a student.
- Ambiguous match fails the row (already planned — keep it).

## Positive Findings

- Correct process boundary (main parses; no generic SQL; no renderer SQLite).
- Clear separation from whole-database import.
- Requirements coverage is strong (mapping, match options, both entry points, preview, memory, summary).
- Sensible open-question resolutions in `decisions.md`.
- Ambiguous match → fail row is the safe product choice.
- Partial success aligns with the requirements’ implied default.

## Recommendation

approve

## Revision note (same day)

Plan and decisions were amended for: concrete IPC `number[]` byte encoding with a 5 MiB cap; skip/update-with-no-match creates; mapped empty clears on update; renderer file input intentional; class-context enrols skipped matches; Students vs class post-import UX. Second review pass: no remaining blocking issues.
