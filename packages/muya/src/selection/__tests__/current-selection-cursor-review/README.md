# Selection and cursor corrections

This group covers DOM endpoint conversion and selection direction.

Corrected:

- Reports no direction for a collapsed caret.
- Preserves anchor and focus order for backward same-block selections.
- Converts content-container child boundaries into character offsets.
- Restores programmatic selections without sorting their endpoints.

Regression coverage: `cursor-selection-failures.spec.ts`.
