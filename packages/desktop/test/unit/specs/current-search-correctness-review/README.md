# Desktop search correction

This group covers validation of regular expressions entered in the search UI.

Corrected:

- Rejects expressions that can match an empty string before dispatching a search.
- Detects zero-width matches beyond the empty-input case.
- Keeps valid expressions and literal searches available.

Regression coverage: `zero-width-regex-validation-failure.spec.ts`.
