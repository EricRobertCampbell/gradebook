# Requirements

Source: [GitHub issue 51](https://github.com/EricRobertCampbell/gradebook/issues/51) — “Edit individual work: default percent to 100 and display the percent sign”.

## Objective

When a teacher adds or edits a piece of work, the weight field is clearly a percent: it starts at 100 for new work, and a percent sign is visible next to the value. Class settings presents that same work weight the same way as the grade-table editor.

## Background

The teacher is the only user. Work is set up as part of the class grading structure: class → category → optional sub-category → work. That structure is edited from the class grade table (header actions that open the structure editor) and from Class settings (assessment setup).

Each category, sub-category, and piece of work has a weight. Sub-category, category, and course percents are weighted averages of the levels below them. Assessment percents on a single piece of work use that work’s weight when rolling up. The stored weight is a relative number: equal weights of `1` or of `100` produce the same averages when every sibling uses the same scale.

Today, when the teacher **adds** a piece of work, the weight field is pre-filled with `1`. The grade-table structure editor labels the field `Weight (%)`. Class settings labels the same field `Weight`. Neither form shows a `%` character beside the input. The grade table header and the individual report already format the saved weight with a trailing `%` (for example `1%`). Class settings work list meta shows `Weight {n}` with no `%`.

Editing an existing piece of work loads the weight that is already stored. Copying a piece of work keeps the source work’s weight.

The assessment editor (one student’s mark on one piece of work) also has a `Weight (%)` field. That value is the **assessment’s** weight for roll-up for that student on that work. When no assessment exists yet, it is pre-filled from the work’s weight. The teacher can change it per student without changing the work’s own weight. That field is labelled `Weight (%)` but has no `%` character beside the input. Whether this issue also updates that field is still open (see Open Questions).

The issue has no body and no comments. The title is the only stakeholder text. Scope decisions from review are recorded under Changes.

## Functional Requirements

1. **Requested.** When the teacher opens the form to **add** a new piece of work, the weight field starts at `100`.
2. **Requested.** On the form used to add or edit a piece of work, the weight field shows a percent sign with the value so the teacher can see that the number is a percent.
3. **Implied.** When the teacher opens the form to **edit** an existing piece of work, the weight field still shows that work’s stored weight, not a forced `100`.
4. **Implied.** Saving a weight of `100` stores `100` and uses it in weighted averages the same way any other positive weight is used today.
5. **Implied.** The teacher can still enter a weight other than `100` when adding or editing work.
6. **Implied.** Existing pieces of work keep their stored weights until the teacher changes them. Nothing is rewritten only because the create default changed.
7. **Requested.** When the teacher **copies** a piece of work, the copy keeps the source work’s weight. Only a blank **Add work** form defaults to `100`.
8. **Requested.** In Class settings assessment setup, the work weight field is labelled as a percent (aligned with the grade-table structure editor) and shows a visible `%` with the value on add/edit, the same as requirement 2.
9. **Requested.** In Class settings, the work list meta shows the weight with a `%` (not only `Weight {n}`).
10. **Requested.** The blank **Add work** create default of `100` is defined in one shared place used by both the grade-table structure editor and Class settings, so those two surfaces cannot drift apart.

## Non-functional Requirements

- The change stays inside the local desktop app. No network or multi-user behaviour is involved.
- Weighted averages and mark maths keep the same meaning: only the create default and how the work weight is labelled change.

## Business Rules

- Weight remains a relative contribution to weighted averages. It is not required to sum to `100` across siblings.
- A create default of `100` instead of `1` does not change how an already-saved weight of `1` is calculated.
- Category and sub-category weight create defaults and labels stay as they are today. This issue covers **work** only.
- Copying work preserves the source weight.

## Acceptance Criteria

- Opening **Add work** (from the grade table or from Class settings) shows `100` in the weight field before the teacher types.
- That same add/edit work form shows a visible `%` with the weight value (not only the word “percent” or “(%)” in the label).
- Opening **Edit work** for a piece of work whose stored weight is `1` still shows `1`, not `100`.
- Saving a new piece of work without changing the weight stores weight `100`.
- After that save, the grade table header for that work shows the weight with a `%` as it does for other works today.
- A class that already has work with weight `1` is unchanged until the teacher edits those records.
- Copying a piece of work whose weight is `1` produces a new work with weight `1`, not `100`.
- In Class settings, the add/edit work weight field is labelled as a percent and shows `%` with the value.
- In Class settings, a listed work shows its weight with a `%` in the meta line.
- Changing the create default in the shared place updates both the grade-table **Add work** form and the Class settings **Add work** form.

## Edge Cases

- The teacher clears the create default and types another positive weight; that value is what is saved.
- The teacher edits work that already has weight `100`; the field shows `100` and still shows the percent sign.
- Add work from a category and add work from a sub-category both use the `100` default and the percent sign.
- Copying work ignores the blank-form default and keeps the source weight, including when that source weight is `100` or any other value.
- Category and sub-category add forms still default to `1` and are unchanged by this issue.

## Out of Scope

- Changing how weighted averages are calculated.
- Migrating existing weights from `1` to `100`.
- Requiring sibling weights to sum to `100`.
- Changing category or sub-category weight defaults, labels, or percent-sign display.
- Changing the assessment editor’s weight field, unless the remaining open question is accepted.
- Changing grade-table header or individual-report weight display (those already show `%`).

## Suggested Improvements

- **User experience.** Show the same visible `%` on the assessment editor’s weight field. See Open Questions for what that field is and what accepting this would change. Declined category/sub-category expansion is recorded under Changes; this assessment-editor item is still awaiting a decision after elaboration.

## Open Questions

1. **Low.** Should the assessment editor’s per-student weight field also show a visible `%` beside the input?

   **What that field is:** On the class grade table, the pencil on a student’s mark opens the assessment editor. That dialog edits one student’s result on one piece of work (score, date, weight, exempt/NHI, notes, adjustments). Its **Weight (%)** field is the weight used when that assessment rolls into the student’s averages. It is pre-filled from the work’s weight when the assessment is new, but the teacher can override it for that student only. Changing it does not change the work’s own weight in the grading structure.

   **What accepting would mean:** Add a visible `%` next to that assessment weight input (same visual treatment as the work form). It would not change the create default for new work, would not change category/sub-category fields, and would not change how assessment weight is stored or calculated.

   **What declining would mean:** Only the work add/edit forms (and Class settings work list meta) gain the visible `%`. The assessment editor keeps today’s `Weight (%)` label with no `%` beside the number.

## Assumptions

- “Edit individual work” means the add/edit form for a piece of work in the grading structure, not the per-student assessment editor and not the work data chart page.
- “Percent” in the issue title means the work **weight** field that is already presented as `Weight (%)` in the grade-table structure editor.
- “Default percent to 100” applies when creating new work (the blank form). Edit continues to show the stored value.
- “Display the percent sign” means a visible `%` with the weight value on that form, beyond the `(%)` already in some labels.
- The issue does not ask to change existing stored weights or the maths of weighted averages.
- No implementation approach is mandated by the issue; the title states outcomes only.
- Copy keeps the source weight (confirmed).
- Scope is work only: category and sub-category weight UX is unchanged (confirmed).

## Changes

- 2026-12-03: Confirmed work-only scope. Declined extending the create default and visible `%` to category and sub-category weight fields; moved that outcome to Out of Scope / Business Rules. Confirmed copy keeps the source weight; moved that into Functional Requirements as **Requested**. Accepted Class settings alignment (percent label, visible `%` on the form, `%` in work list meta) and a shared create default for work weight; moved both into Functional Requirements as **Requested**. Left the assessment-editor `%` suggestion open and expanded the open question with what that field is and what accept/decline means.
