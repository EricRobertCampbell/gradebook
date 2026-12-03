# Requirements

Source: [GitHub issue 60](https://github.com/EricRobertCampbell/gradebook/issues/60) — “Email students directly from the program”.

## Objective

A teacher can compose and send an email to a student from Local Gradebook via the teacher’s Gmail account, optionally including that student’s parents and counsellors as carbon copy (Cc) or blind carbon copy (Bcc) recipients. Counsellors are first-class contacts, linked to students the same way parents are.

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

### Gmail send research (API vs SMTP)

Current users all use Gmail. Two practical send paths:

| | **Gmail API** (`users.messages.send`) | **Gmail SMTP** (`smtp.gmail.com`) |
| --- | --- | --- |
| Auth for a shipped app | OAuth 2.0; store a refresh token locally | Either an **app password**, or OAuth 2.0 with SASL XOAUTH2 |
| OAuth scope | `https://www.googleapis.com/auth/gmail.send` (**sensitive**: send only) | OAuth path requires `https://mail.google.com/` (**restricted**: full mailbox read/compose/send/delete) |
| Google’s guidance | Prefer granular Gmail API scopes when you only need to send | If you do not need full mailbox access, migrate to the Gmail API |
| Verification burden | Sensitive-scope OAuth verification for a public app; no restricted-scope security assessment for `gmail.send` alone | Restricted-scope verification for OAuth SMTP; Google expects the app to justify full mail access |
| App passwords | Not used | Works for many personal Gmail accounts with 2-Step Verification; Workspace admins can disable app passwords; long-lived secret stored in the app |
| Setup for the teacher | One Google sign-in / consent in the app | App password: manual Google Account setup. OAuth SMTP: same Cloud project work as the API, plus the broader scope |
| Non-Gmail later | Gmail-only | SMTP could later point at other hosts, but that is out of scope while all users are on Gmail |
| Daily limits | Gmail account sending limits still apply | Same Gmail sending limits (e.g. 500/day personal, 2 000/day many Workspace accounts); SMTP also caps recipients per message |

**Research conclusion (recommendation, not yet a requirement):** prefer the **Gmail API** with `gmail.send` over Gmail SMTP. For send-only, the API’s narrower scope matches the feature, avoids requesting full mailbox access, and follows Google’s own migration guidance away from `https://mail.google.com/` for apps that only send. App-password SMTP is simpler for a single personal machine but is a weaker fit for a shared product (manual secret setup, Workspace disablement, password-like credential in a PII database). SMTP+OAuth is the worst of both for this app: same OAuth plumbing as the API, plus a restricted scope the product does not need.

Final choice between Gmail API and Gmail SMTP remains **Open Question 1**.

## Functional Requirements

1. **Requested.** The teacher can compose and send an email to a student from the program, using the teacher’s Gmail account.
2. **Requested.** The teacher can optionally include that student’s parents as Cc or Bcc recipients on that email.
3. **Requested.** The teacher can optionally include that student’s counsellors as Cc or Bcc recipients on that email.
4. **Implied.** The student is the primary recipient (To) when the teacher emails that student.
5. **Implied.** Including parents or counsellors is optional for each send; the teacher can email the student alone.
6. **Implied.** When parents or counsellors are included, the teacher chooses whether each included group (or person) is placed on Cc or on Bcc.
7. **Implied.** Parent recipients come from the parents linked to that student and from the email addresses stored on those parent records.
8. **Implied.** Counsellor recipients come from the counsellors linked to that student and from the email addresses stored on those counsellor records.
9. **Implied.** Only addresses that exist for the chosen people are used. Empty email fields are not treated as recipients.
10. **Requested.** The teacher can start that email from the student page.
11. **Requested.** The teacher can start that email from the class grade page, via an icon next to the student’s name.
12. **Requested.** When including parents, the teacher can choose which of that student’s parent email addresses to include, rather than always taking every address.
13. **Requested.** When the student has no email, the teacher is told clearly and pointed to edit student details, instead of a silent dead end.
14. **Requested.** Counsellors are a distinct contact type stored in the gradebook, separate from parents and students.
15. **Requested.** Counsellors link to students many-to-many, in the same pattern as parents: one counsellor may be linked to many students, and one student may have many counsellors.
16. **Requested.** When the teacher selects a counsellor to link to a student, the control autosuggests counsellors already in the system so an existing counsellor is reused rather than duplicated.
17. **Requested.** When a class context exists for the send, the compose flow can offer a simple subject prefill such as the student display name and class name; the teacher can still clear or change it. A blank subject remains allowed.

## Non-functional Requirements

- Student, parent, and counsellor contact details remain local gradebook data. Sending mail must not upload the gradebook database or invent a remote gradebook account.
- Connecting the teacher’s Gmail account and sending a message is an intentional leave of the local-only boundary for those addresses, the message content, and whatever credential or token the chosen Gmail path requires. The rest of the gradebook stays local.
- The teacher must be able to see which addresses will be used before the mail is sent, so they do not Cc or Bcc the wrong people.
- Gmail credentials or tokens stored for sending are handled as secrets on the teacher’s machine, not shipped in backups the teacher did not request, and not logged.

## Business Rules

- A student has at most one stored email address.
- A parent has at most two stored email addresses. Either or both may be empty.
- Parents are linked to students many-to-many. Only parents linked to the student being emailed are candidates for that send.
- Counsellors are linked to students many-to-many. Only counsellors linked to the student being emailed are candidates for that send.
- The same counsellor record can be linked to many students; linking reuses the existing counsellor when the teacher picks one from autosuggest.
- Email fields that are empty are not recipients. Invalid addresses are already rejected when student or parent records are saved; counsellor emails follow the same validation idea.
- The send path uses the teacher’s Gmail account. The exact API (Gmail API vs SMTP) is still open.

## Acceptance Criteria

- From the student page, the teacher can open a compose flow whose To recipient is the chosen student’s stored email when that student has one.
- From the class grade page, an icon next to the student’s name opens the same kind of compose flow for that student.
- When the teacher chooses to include parents, the teacher can select which non-empty parent emails on parents linked to that student are placed on Cc or on Bcc as chosen for that send.
- When the teacher chooses not to include parents, no parent address is added as Cc or Bcc.
- When the teacher chooses to include counsellors, counsellor addresses for counsellors linked to that student can be placed on Cc or on Bcc as the teacher chose.
- When the teacher chooses not to include counsellors, no counsellor address is added as Cc or Bcc.
- A parent or counsellor with no stored email is not added as a recipient.
- The teacher can still email the student when that student has parents or counsellors but the teacher leaves those groups out.
- The teacher can create a counsellor, link an existing counsellor to a student via autosuggest, and unlink a counsellor, without inventing a second record for the same person when autosuggest is used.
- When the student has no email and the teacher tries to start mail, the UI explains the problem and points the teacher to edit student details.
- When the compose flow is opened from a class context, a subject prefill using the student display name and class name is available; the teacher can edit or clear it before sending.
- After the teacher confirms send, the message goes out through the teacher’s connected Gmail account (mechanism per Open Question 1).

## Edge Cases

- The student has no email. The teacher gets clear guidance to edit student details (see Functional Requirement 13). Whether a parent- or counsellor-only send is allowed remains open.
- The student has parents, but every parent email field is empty. Parent inclusion adds no addresses.
- A parent has one email filled and one empty. Only the filled address is a candidate recipient; the teacher may still leave it unchecked.
- A parent or counsellor is linked to several students. Only the link to the student being emailed matters for that send.
- The student has several linked parents or counsellors. Their non-empty addresses are candidates when that group is included; the teacher picks which parent addresses to use.
- Autosuggest shows existing counsellors; the teacher can still create a new counsellor when none matches.
- Counsellor contacts are missing or incomplete. Counsellor inclusion cannot add addresses that do not exist.
- Gmail auth fails, the token or app password is rejected, or Gmail rate-limits the send. The teacher gets a clear failure path and the local gradebook data is unchanged.
- The teacher is offline. Compose may still be drafted locally if the UI allows it, but send cannot complete until Gmail is reachable.

## Out of Scope

- Sending email that is not about contacting a student (for example school-wide announcements with no student To).
- Built-in chat, SMS, or push notification.
- Automatic emails on mark entry, missing work, or report generation.
- Mail merge of grades, comments, or report content into the message body.
- Supporting non-Gmail providers while all current users are on Gmail.
- Handing off to the OS default mail client via `mailto:` (suggested improvement declined; see Changes).
- Replacing the teacher’s Gmail account with a gradebook-operated shared inbox.

## Suggested Improvements

None pending. Accepted and declined items are recorded under Changes.

## Open Questions

1. **High.** Use the **Gmail API** (`gmail.send`) or **Gmail SMTP** (app password or OAuth XOAUTH2)? Research above recommends the Gmail API; confirm before `/plan-feature`.
2. **Medium.** When parents are included, is the default Cc, Bcc, or an explicit choice with no default preference? Same question for counsellors.
3. **Medium.** If the student has no email, is the teacher blocked from sending, or allowed to send with only parent/counsellor recipients after the empty-email guidance?
4. **Medium.** Is one student per send enough for this issue, or must the teacher email several students in one action (for example a whole class)?
5. **Low.** Should the gradebook remember the teacher’s last Cc/Bcc choices for parents or counsellors, or start fresh each time?
6. **Low.** May the teacher type an extra ad-hoc address for one send without saving it on a record?
7. **Low.** How many email fields does a counsellor record need (one like students, or two like parents)?

## Assumptions

- “Email a student” means the student’s stored email is the To recipient when present.
- “Optionally including parents as cc / bcc” means the teacher can add linked parents’ addresses on Cc or Bcc for that send, not that every email must include them.
- Counsellors follow the parent association pattern: separate table, many-to-many with students, reusable across students, autosuggest on link.
- Entry points are the student page and an icon next to the student name on the class grade page.
- All current teachers use Gmail; the first mail integration targets Gmail only.
- The OS mail-client / `mailto:` approach was considered and declined.
- Subject prefills are optional helpers, not forced template language.
- British spelling “counsellor” matches the issue and project language.

## Changes

- 2026-11-26: Initial requirements from issue 60.
- 2026-12-03: Recorded that all current users use Gmail; added Gmail API vs SMTP research and recommendation (API with `gmail.send`); left final send-path choice as High Open Question 1. Accepted counsellor model: new counsellor table, many-to-many with students, autosuggest of existing counsellors on link. Accepted entry points: student page and grade-page icon beside the student name. Accepted suggested improvements 2–7 (student-page action; pick parent addresses; empty-email guidance; counsellor contacts; grade-page entry refined from class-roster; subject prefills). Declined suggested improvement 1 (OS mail client / `mailto:`). Moved accepted items into Functional Requirements as **Requested**; cleared Suggested Improvements; updated Background, Business Rules, Acceptance Criteria, Edge Cases, Out of Scope, and Assumptions.
`)