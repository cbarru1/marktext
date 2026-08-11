# Settings correctness corrections

This group covers locale selection and preference schema consistency.

Corrected:

- Maps Chinese system locales to the appropriate supported translation.
- Keeps preference defaults synchronized with the validation schema.
- Validates complete preference batches before applying any item.
- Enforces enum, range, pattern, array, and primitive-type constraints consistently.

Regression coverage: `system-locale-failure.spec.ts`, `preference-default-consistency-failures.spec.ts`, and `preference-batch-update-failure.spec.ts`.
