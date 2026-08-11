# Encoding and line-ending corrections

This group covers file decoding and Markdown line-ending fidelity.

Corrected:

- Detects UTF-32 byte-order marks before overlapping UTF-16 signatures.
- Canonicalizes encoding names consistently.
- Distinguishes LF, CRLF, and CR line endings correctly.
- Handles trailing question marks without corrupting editor parsing.

Regression coverage: `encoding-detection-failures.spec.ts`, `line-ending-detection-failures.spec.ts`, and `trailing-question-mark-failure.spec.ts`.
