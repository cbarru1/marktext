# Regex replace-all correction

This group covers capture expansion during replace-all.

Corrected:

- Expands capture groups independently for each match.
- Prevents the first match's captured value from being reused for later replacements.
- Preserves single-replacement behavior.

Regression coverage: `regex-replace-all-failure.spec.ts`.
