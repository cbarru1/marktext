# Muya injection corrections

This group covers HTML and regular-expression injection in editor utilities.

Corrected:

- Escapes PlantUML error output before inserting it into HTML.
- Escapes reference labels before constructing regular expressions.
- Preserves literal labels while preventing regex metacharacters from changing match behavior.

Regression coverage: `plantuml-html-injection-failure.spec.ts` and `reference-label-regex-injection-failures.spec.ts`.
