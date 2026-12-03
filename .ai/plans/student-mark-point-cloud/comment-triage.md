# Comment triage

## Summary

- Address: 1, 2, 3
- Band-aid: none
- Defer: none
- Ignore: 4, 5

## Items

### 1. Category palette reuses pass/success hues

- **Source:** finding #1 (frontend / general)
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** `--success` / `--colour-info` are the at-or-above-cutoff colours on distribution charts. Using them for category fills fights the “colour by category, not by cutoff” requirement.

### 2. Individual report computes contributions twice

- **Source:** finding #2 (frontend / general)
- **Severity:** S3 — Medium
- **Likelihood:** L1 — Probable
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** `markContributionPoints` runs for the print checkbox and again inside the panel on every render.

### 3. Missing unequal within-subcategory weight test

- **Source:** finding #3 (testing)
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Nested equal-weight cases pass; unequal assessment weights inside one subcategory are the easiest place to get the leaf share wrong.

### 4. Inline prop object types instead of interfaces

- **Source:** finding #4 (conventions)
- **Severity:** S4 — Low
- **Likelihood:** L3 — Unlikely
- **Effort:** E1 — Small
- **Disposition:** ignore
- **Rationale:** Existing chart components use the same inline prop style; no defect.

### 5. package-lock.json churn from local npm install

- **Source:** finding #5 (general)
- **Severity:** S4 — Low
- **Likelihood:** L3 — Unlikely
- **Effort:** E2 — Moderate
- **Disposition:** ignore
- **Rationale:** Lockfile still resolves; reverting mid-PR risks unrelated noise. Not a behaviour defect.
