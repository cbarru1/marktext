# Desktop lint corrections

This group turns the desktop lint baseline into an executable regression gate.

Corrected:

- Removed the remaining actionable ESLint errors and warnings.
- Aligned established TypeScript non-null-assertion usage with the lint policy.
- Allowed explicit long-form Vue bindings used by accessibility source checks.
- Fixed template formatting and unused bindings.

Regression coverage: `eslint-failures.spec.ts`.
