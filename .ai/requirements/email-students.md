# Requirements

Source: [GitHub issue 60](https://github.com/EricRobertCampbell/gradebook/issues/60) — “Email students directly from the program”.

## Objective

A teacher can compose and send an email to one student from Local Gradebook via the teacher’s Gmail account (Gmail API), optionally including that student’s parents and counsellors as carbon copy (Cc) or blind carbon copy (Bcc) recipients. Counsellors are first-class contacts, linked to students the same way parents are.

## Background

The teacher uses a local desktop gradebook. Student and parent records stay on the teacher’s machine in SQLite. There is no cloud gradebook account today. All current users send mail from Gmail.

Contact data on the student:

| Person     | Where stored                         | Email fields                                   | Linked how                                    |
| ---------- | ------------------------------------ | ---------------------------------------------- | --------------------------------------------- |
| Student    | `students`                           | One optional email                             | N/A                                           |
| Parent     | `parents`, via `student_parents`     | Up to two optional emails (`emailAddress1`, `2`) | Many-to-many with the student               |
| Counsellor | New `counsellors` table (required), via a student–counsellor link table | Email on the counsellor record (details at planning) | Many-to-many with the student; one counsellor commonly has many students |

The teacher adds and edits the student’s email on student create/update (`Students` tab modal; student settings). The student page (`#/students/<id>`) shows that email when present, lists linked parents with their emails, and is where parents are added, updated, or removed. Class enrolment and the grade table do not expose email actions today.

Email addresses are optional. Empty strings are allowed; non-empty values must be valid email addresses. There is no in-app compose UI and no mail send path today.

### Gmail send path (decided)

Send uses the **Gmail API** (`users.messages.send`) with the `https://www.googleapis.com/auth/gmail.send` scope. SMTP and OS `mailto:` hand-off are out of scope.

Earlier comparison (kept for context):

| | **Gmail API** (`users.messages.send`) | **Gmail SMTP** (`smtp.gmail.com`) |
| --- | --- | --- |
| Auth for a shipped app | OAuth 2.0; store a refresh token locally | Either an **app password**, or OAuth 2.0 with SASL XOAUTH2 |
| OAuth scope | `https://www.googleapis.com/auth/gmail.send` (**sensitive**: send only) | OAuth path requires `https://mail.google.com/` (**restricted**: full mailbox read/compose/send/delete) |
| Google’s guidance | Prefer granular Gmail API scopes when you only need to send | If you do not need full mailbox access, migrate to the Gmail API |
| Verification burden | Sensitive-scope OAuth verification for a public app; no restricted-scope security assessment for `gmail.send` alone | Restricted-scope verification for OAuth SMTP; Google expects the app to justify full mail access |

Google Cloud OAuth client setup (Cloud project, consent screen, client ID/secret, verification) is done by the stakeholder outside this feature’s implementation work. The product is built as though those credentials are already available to the app; wiring and teacher sign-in still belong in planning/implementation, but creating the Google Cloud app is not a blocker for writing the feature.

### Scheduled send (research note)

The public Gmail API does **not** expose Gmail’s UI “Schedule send” feature. `users.messages.send` and `users.drafts.send` deliver immediately; there is no `sendAt` (or equivalent) parameter, and the API cannot place a message in Gmail’s Scheduled folder. Workarounds (not in scope unless accepted later): create a draft and send it later from an external scheduler, or let the teacher schedule from the Gmail UI after opening a draft there.

## Functional Requirements

1. **Requested.** The teacher can compose and send an email to a student from the program via the Gmail API, using the teacher’s Gmail account.
2. **Requested.** The teacher can optionally include that student’s parents as Cc or Bcc recipients on that email.
3. **Requested.** The teacher can optionally include that student’s counsellors as Cc or Bcc recipients on that email.
4. **Implied.** The student is the primary recipient (To) when the teacher emails that student.
5. **Implied.** Including parents or counsellors is optional for each send; the teacher can email the student alone.
6. **Implied.** When parents or counsellors are included, the teacher chooses whether each included group (or person) is placed on Cc or on Bcc.
7. **Implied.** Parent recipients come from the parents linked to that student and from the email addresses stored on those parent records.
8. **Implied.** Counsellor recipients come from the counsellors linked to that student and from the email addresses stored on those counsellor records.
9. **Implied.** Only addresses that exist for the chosen people are used. Empty email fields are not treated as recipients.
10. **Requested.** The teacher can start that email from the student page when the student has a stored email.
11. **Requested.** The teacher can start that email from the class grade page, via an icon next to the student’s name, when that student has a stored email.
12. **Requested.** When including parents, the teacher can choose which of that student’s parent email addresses to include, rather than always taking every address.
13. **Requested.** When the student has no email, the program does not offer the email action (no compose entry on the student page or grade-page icon for that student).
14. **Requested.** Counsellors are a distinct contact type stored in the gradebook, separate from parents and students.
15. **Requested.** Counsellors link to students many-to-many, in the same pattern as parents: one counsellor may be linked to many students, and one student may have many counsellors.
16. **Requested.** When the teacher selects a counsellor to link to a student, the control autosuggests counsellors already in the system so an existing counsellor is reused rather than duplicated.
17. **Requested.** When a class context exists for the send, the compose flow can offer a simple subject prefill such as the student display name and class name; the teacher can still clear or change it. A blank subject remains allowed.
18. **Requested.** Each send is for exactly one student. There is no multi-student or whole-class send in this feature.
19. **Implied.** After the teacher confirms send, the message is submitted immediately through the Gmail API (not scheduled for later delivery).

## Non-functional Requirements

- Student, parent, and counsellor contact details remain local gradebook data. Sending mail must not upload the gradebook database or invent a remote gradebook account.
- Connecting the teacher’s Gmail account and sending a message is an intentional leave of the local-only boundary for those addresses, the message content, and the OAuth tokens the Gmail API path requires. The rest of the gradebook stays local.
- The teacher must be able to see which addresses will be used before the mail is sent, so they do not Cc or Bcc the wrong people.
- Gmail OAuth tokens stored for sending are handled as secrets on the teacher’s machine, not shipped in backups the teacher did not request, and not logged.
- Google Cloud project / OAuth client registration is provided by the stakeholder; the app consumes configured credentials rather than guiding Cloud Console setup inside this feature.

## Business Rules

- A student has at most one stored email address.
- A parent has at most two stored email addresses. Either or both may be empty.
- Parents are linked to students many-to-many. Only parents linked to the student being emailed are candidates for that send.
- Counsellors are linked to students many-to-many. Only counsellors linked to the student being emailed are candidates for that send.
- The same counsellor record can be linked to many students; linking reuses the existing counsellor when the teacher picks one from autosuggest.
- Email fields that are empty are not recipients. Invalid addresses are already rejected when student or parent records are saved; counsellor emails follow the same validation idea.
- Mail is sent with the Gmail API (`gmail.send`) as the authenticated teacher.
- A student without a stored email is not a mail candidate; the UI does not present the email action for that student.
- One compose/send covers one student only.

## Acceptance Criteria

- From the student page, when the student has a stored email, the teacher can open a compose flow whose To recipient is that email.
- From the class grade page, when the student has a stored email, an icon next to the student’s name opens the same kind of compose flow for that student.
- When the student has no stored email, the student page and grade page do not offer the email action for that student.
- When the teacher chooses to include parents, the teacher can select which non-empty parent emails on parents linked to that student are placed on Cc or on Bcc as chosen for that send.
- When the teacher chooses not to include parents, no parent address is added as Cc or Bcc.
- When the teacher chooses to include counsellors, counsellor addresses for counsellors linked to that student can be placed on Cc or on Bcc as the teacher chose.
- When the teacher chooses not to include counsellors, no counsellor address is added as Cc or Bcc.
- A parent or counsellor with no stored email is not added as a recipient.
- The teacher can still email the student when that student has parents or counsellors but the teacher leaves those groups out.
- The teacher can create a counsellor, link an existing counsellor to a student via autosuggest, and unlink a counsellor, without inventing a second record for the same person when autosuggest is used.
- When the compose flow is opened from a class context, a subject prefill using the student display name and class name is available; the teacher can edit or clear it before sending.
- The compose flow is always for a single student; there is no control to add further students as To recipients for the same send.
- After the teacher confirms send, the message is sent immediately through the Gmail API with the teacher’s connected account.

## Edge Cases

- The student has no email. The email action is not offered on the student page or beside that name on the grade page.
- The student has parents, but every parent email field is empty. Parent inclusion adds no addresses.
- A parent has one email filled and one empty. Only the filled address is a candidate recipient; the teacher may still leave it unchecked.
- A parent or counsellor is linked to several students. Only the link to the student being emailed matters for that send.
- The student has several linked parents or counsellors. Their non-empty addresses are candidates when that group is included; the teacher picks which parent addresses to use.
- Autosuggest shows existing counsellors; the teacher can still create a new counsellor when none matches.
- Counsellor contacts are missing or incomplete. Counsellor inclusion cannot add addresses that do not exist.
- Gmail OAuth fails, the token is rejected, or Gmail rate-limits the send. The teacher gets a clear failure path and the local gradebook data is unchanged.
- The teacher is offline. Compose may still be drafted locally if the UI allows it, but send cannot complete until Gmail is reachable.
- The teacher’s Gmail connection is not yet authorised. Send cannot complete until they complete sign-in; the gradebook still does not offer mail for students without an email address.

## Out of Scope

- Sending email that is not about contacting a student (for example school-wide announcements with no student To).
- Emailing several students in one send, or whole-class mail merge.
- Scheduling send for a later time (Gmail API has no native schedule-send; see Background).
- Built-in chat, SMS, or push notification.
- Automatic emails on mark entry, missing work, or report generation.
- Mail merge of grades, comments, or report content into the message body.
- Supporting non-Gmail providers while all current users are on Gmail.
- Handing off to the OS default mail client via `mailto:` (suggested improvement declined; see Changes).
- Gmail SMTP as an alternative transport.
- Creating or verifying the Google Cloud OAuth app in Cloud Console (stakeholder responsibility; the feature assumes credentials will be supplied).
- Replacing the teacher’s Gmail account with a gradebook-operated shared inbox.

## Suggested Improvements

None pending. Accepted and declined items are recorded under Changes.

## Open Questions

1. **Medium (deferred).** When parents are included, is the default Cc, Bcc, or an explicit choice with no default preference? Same question for counsellors. Left for later; planning may pick a temporary explicit-choice UI without locking a product default.
2. **Low.** Should the gradebook remember the teacher’s last Cc/Bcc choices for parents or counsellors, or start fresh each time?
3. **Low.** May the teacher type an extra ad-hoc address for one send without saving it on a record?
4. **Low.** How many email fields does a counsellor record need (one like students, or two like parents)?

## Assumptions

- “Email a student” means the student’s stored email is the To recipient; without that address the action is not offered.
- “Optionally including parents as cc / bcc” means the teacher can add linked parents’ addresses on Cc or Bcc for that send, not that every email must include them.
- Counsellors follow the parent association pattern: separate table, many-to-many with students, reusable across students, autosuggest on link.
- Entry points are the student page and an icon next to the student name on the class grade page, only when the student has an email.
- All current teachers use Gmail; mail uses the Gmail API only.
- Google Cloud OAuth client credentials will be supplied by the stakeholder; implementation proceeds as if that setup is already sorted.
- The OS mail-client / `mailto:` approach was considered and declined.
- Subject prefills are optional helpers, not forced template language.
- Immediate send only; scheduled delivery is not part of this feature.
- British spelling “counsellor” matches the issue and project language.

## Changes

- 2026-11-26: Initial requirements from issue 60.
- 2026-12-03: Recorded that all current users use Gmail; added Gmail API vs SMTP research and recommendation (API with `gmail.send`); left final send-path choice as High Open Question 1. Accepted counsellor model: new counsellor table, many-to-many with students, autosuggest of existing counsellors on link. Accepted entry points: student page and grade-page icon beside the student name. Accepted suggested improvements 2–7 (student-page action; pick parent addresses; empty-email guidance; counsellor contacts; grade-page entry refined from class-roster; subject prefills). Declined suggested improvement 1 (OS mail client / `mailto:`). Moved accepted items into Functional Requirements as **Requested**; cleared Suggested Improvements; updated Background, Business Rules, Acceptance Criteria, Edge Cases, Out of Scope, and Assumptions.
- 2026-12-03: Accepted Gmail API as the send path; Google Cloud app setup is stakeholder-owned and assumed available. When the student has no email, do not offer the email action (replaces the earlier “show guidance on attempt” requirement). One student per send. Cc/Bcc defaults deferred. Noted that the Gmail API has no native schedule-send; scheduled delivery is out of scope. Removed answered High/Medium open questions; updated Functional Requirements, Business Rules, Acceptance Criteria, Edge Cases, Out of Scope, and Assumptions.
`)