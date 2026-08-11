# Search correctness corrections

This group covers literal queries, Unicode word matching, and replacement captures.

Corrected:

- Escapes all regular-expression metacharacters in literal-search mode.
- Uses Unicode-aware whole-word boundaries.
- Expands multi-digit capture references such as `$10`.
- Replaces unmatched optional captures with an empty string.

Regression coverage: `search-helper-failures.spec.ts`.
