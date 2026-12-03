# Comment triage — student spreadsheet import

Source: code-review findings after `/runthrough-feature` implementation.

| ID | Disposition | Severity | Likelihood | Effort | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | address | S2 | L1 | E2 | Resolve class up front; per-row create+enrol consistency |
| 2 | address | S2 | L1 | E1 | Fix Excel richText/Date formatting |
| 3 | address | S3 | L2 | E2 | Preserve source row numbers |
| 4 | address | S3 | L1 | E1 | Tighten header heuristic |
| 5 | address | S3 | L1 | E2 | Recompute labels from previewRows when header toggled |
| 6 | address | S3 | L1 | E1 | Filter only when studentIds non-empty |
| 7 | address | S3 | L1 | E1 | Friendlier errors with next steps |
| 8 | address | S3 | L1 | E1 | Inline mapping dead-end messages |
| 9 | address | S3 | L2 | E2 | Load students once; preload enrolments |
| 10 | address | S3 | L2 | E1 | Check `file.size` before reading |
| 11 | band-aid | S3 | L3 | E1 | Cap row count; defer zip-bomb hardening |
| 12 | address | S3 | L1 | E2 | Add tests for fixed high-risk paths |
| 13 | address | S4 | L3 | E1 | interface for props (touching file) |
| 14 | address | S4 | L1 | E1 | Use existing colour tokens |
| 15 | ignore | S4 | L3 | E1 | Scoped later if needed |
| 16 | address | S4 | L3 | E1 | Merge constants imports |
| 17 | defer | S4 | L2 | E2 | Lockfile churn from npm install |
| 18 | defer | S4 | L3 | E2 | Cap mapping memory later |
| 19 | address | S4 | L2 | E1 | One line of update-empty copy |
| 20 | defer | S4 | L2 | E2 | Label-based default mapping |
| 21 | defer | S4 | L2 | E2 | Encoding detection |
