# Markdown correctness corrections

This group covers CommonMark inline parsing and fenced-code fidelity.

Corrected:

- Supports every escapable ASCII punctuation character.
- Decodes decimal and hexadecimal numeric character references.
- Normalizes whitespace and case in reference labels.
- Parses quoted and parenthesized link and image titles separately from destinations.
- Preserves tilde fences when an info string contains backticks.

Regression coverage: `inline-commonmark-failures.spec.ts` and `code-fence-fidelity-failure.spec.ts`.
