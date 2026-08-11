# Desktop selection correction

This group covers search-field prefill from the current editor selection.

Corrected:

- Captures selected text before the search bar steals editor focus.
- Prevents a later selection-change event from overwriting the intended query.
- Selects the existing query when reopening Find.

Regression coverage: `selection-prefill-failure.spec.ts`.
