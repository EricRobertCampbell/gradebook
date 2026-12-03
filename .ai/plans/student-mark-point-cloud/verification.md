# Verification

## Commands

```bash
npm run check
```

Result (2026-12-03): typecheck, lint, and Vitest all passed (`213` tests).

Focused earlier:

```bash
npm run test -- src/shared/mark-contributions.test.ts src/shared/grade-distribution.test.ts
```

Passed (`29` tests in those files).

## Manual UI (not exercised in this environment)

- Student class data: point cloud above course histogram/raincloud; tooltip; empty state.
- Individual report: chart on screen; “Include point cloud when printing” checked/unchecked; print preview hide/show.
