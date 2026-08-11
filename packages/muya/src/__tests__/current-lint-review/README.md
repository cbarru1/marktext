# Muya lint corrections

This group turns Muya's ESLint and Stylelint baselines into regression gates.

Corrected:

- Resolved TypeScript, regular-expression, complexity-policy, import-order, and formatting findings.
- Corrected CSS property ordering and selector ordering.
- Made lint paths independent of the process working directory.
- Increased the audit timeout to accommodate the complete package scan.

Regression coverage: `lint-failures.spec.ts`.
