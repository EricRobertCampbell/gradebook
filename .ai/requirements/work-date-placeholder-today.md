# Requirements

Source: [GitHub issue 52](https://github.com/EricRobertCampbell/gradebook/issues/52) — “Edit individual work: default the date to the date created”.

## Objective

When a teacher adds or edits a piece of work and the date field is empty, show today’s date as a suggestion. Leaving the field untouched keeps the saved date blank; a pointer click into the field adopts today’s date as the entered value. The same empty-date suggestion pattern applies in the assessment editor.

## Background

The teacher uses a local desktop gradebook. A piece of work is one graded item under a category or sub-category. Teachers create and edit work from two places that share the same fields: class assessment setup (`#/<school-year-id>/<class-id>/settings`) and the grade-table structure editor opened from a work column header on `#/<school-year-id>/<class-id>`.

The work form includes an optional Date field labelled `Date (YYYY-MM-DD)`. Today that field starts empty for a new work, and empty or with the stored date when editing. The visible placeholder is the format hint `YYYY-MM-DD`. Saving with an empty date stores no work date. The work date, when set, appears next to the work name in assessment setup and in the grade-table work header.

Separately, each student’s assessment has its own date. Opening the assessment editor for a mark already fills that assessment date with today when none is stored. That pre-fill is a real entered value, not a suggestion, and differs from the work-date behaviour this request defines.

## Functional Requirements

1. **Requested.** When the teacher opens the work form and the date field has no stored value, today’s date is shown as a suggestion (placeholder), not as the field’s entered value.
2. **Requested.** If the teacher saves without interacting with the date field, the work is saved with a blank date.
3. **Requested.** If the teacher activates the empty date field with a pointer (for example a click), the field’s value becomes today’s date (YYYY-MM-DD).
4. **Requested.** Keyboard focus alone (including Tab into the empty date field) does not set the value. The entered value stays empty until a pointer activation or until the teacher types a date.
5. **Implied.** After a pointer activation fills the value, saving without further edits stores that date on the work.
6. **Implied.** The teacher can still clear the date, type a different date, or leave the filled value, and save that choice.
7. **Requested.** After a pointer activation fills today’s date and the teacher has not edited that value further, they can clear that auto-filled date (for example with Escape or an explicit clear control) and save with a blank date.
8. **Implied.** When the work already has a stored date, the form shows that date as the value. Today’s date is not shown as a suggestion in place of it.
9. **Implied.** The same date suggestion behaviour applies wherever the teacher adds or edits a piece of work (class assessment setup and the grade-table structure editor).
10. **Requested.** Both Add work and Edit work with a blank date use this behaviour.
11. **Implied.** A blank work date remains optional. Percent calculations and marks do not require a work date.
12. **Requested.** The assessment editor’s empty date field uses the same suggestion and pointer-to-fill behaviour as the work date field (optional blank until pointer activation), so teachers see one pattern for empty dates.
13. **Requested.** The empty-date suggestion and pointer-to-fill behaviour is shared so the work editors (and the assessment editor) cannot drift apart.

## Non-functional Requirements

- The suggestion is visible in the empty date field without requiring the teacher to open help or documentation.
- Pointer activation fills today’s date; keyboard-only teachers can still type a date or leave the field blank without an automatic fill from Tab.
- Work and assessment date storage stays local with the rest of the gradebook data.

## Business Rules

- A work date is optional. Empty means no date on that piece of work.
- Empty string and null both mean no work date after save.
- The suggestion is always the current calendar day on the teacher’s machine, not a stored creation timestamp for the work row.
- “Today” for the placeholder is the calendar date when the empty field is shown; “today” for the filled value is the calendar date when the pointer activates the empty field.
- Assessment dates follow the same empty-suggestion and pointer-to-fill rules as work dates under this change.

## Acceptance Criteria

- Given the teacher opens Add work with an empty date field, the field shows today’s date as a suggestion and the entered value is still empty.
- When the teacher fills name, maximum score, and weight, leaves the date field untouched, and saves, the new work has no date.
- When the teacher opens Add work, clicks the empty date field, then saves without changing that value, the work’s date is today’s date in YYYY-MM-DD form.
- When the teacher tabs into the empty date field and saves without typing or clicking it, the work has no date.
- When the teacher edits a work that already has a date, that stored date is shown as the value; clicking the field does not replace it with today.
- When the teacher edits a work with no date, the empty-field suggestion and pointer-to-fill behaviour match Add work.
- The behaviour is the same from class assessment setup and from the grade-table structure editor.
- After a pointer fill, the teacher can clear the auto-filled date (without having edited it further) and save; the work then has no date.
- When the assessment editor opens with no stored assessment date, the date field shows today’s date as a suggestion with an empty entered value; a pointer click fills today; Tab alone does not.

## Edge Cases

- The teacher clicks the empty date field, then clears it before saving: the work (or assessment) is saved with no date.
- The teacher clicks the empty date field, then types a different valid date: that typed date is saved.
- The teacher tabs through the empty date field without a pointer click: the value stays empty and a blank date is saved if they do not type one.
- The form is opened just before midnight and clicked just after: the filled value is the date at the moment of the pointer activation.
- An invalid date string the teacher types is rejected by existing validation; this request does not change the YYYY-MM-DD rule.

## Out of Scope

- Making the work date required.
- Changing where the work date is displayed after it is saved.
- Native date-picker controls, unless chosen later as an implementation detail.
- Copying work, reordering work, or any other work action beyond the date field on add/edit.
- Changing assessment score, weight, status, notes, or adjustments beyond the empty assessment date suggestion behaviour above.

## Suggested Improvements

None remaining. The earlier proposals were accepted and moved into Functional Requirements.

## Open Questions

None. The earlier questions were answered: the suggestion is today’s calendar date; only a pointer event fills the value; Add work and blank-date Edit work are both in scope.

## Assumptions

- **Assumption.** Both UI entry points for work (assessment setup and grade-table structure editor) remain in scope.
- **Assumption.** “Clear” after an untouched pointer fill may be Escape, an explicit control, or equivalent; the requirement is that the teacher can return to blank without retyping the whole form.
- **Suggestion (non-binding, from stakeholder).** Show the default as suggestion/placeholder text rather than as a pre-filled value so untouched saves stay blank. Recorded as Functional Requirements 1–3 because the issue states this as the desired outcome, not merely an optional idea.

## Change log

- Initial specification from issue #52.
- 3 December 2026. Confirmed today’s calendar date (not a creation timestamp); pointer activation only (not Tab/focus); Add work and blank-date Edit work both in scope. Accepted all suggested improvements: clear after untouched auto-fill; assessment editor aligned to the same suggestion pattern; shared behaviour across editors. Updated objective, functional requirements, non-functionals, business rules, acceptance criteria, edge cases, and out of scope. Cleared Open Questions and Suggested Improvements.
