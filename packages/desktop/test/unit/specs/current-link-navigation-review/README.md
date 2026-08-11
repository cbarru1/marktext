# Link navigation corrections

This group covers internal anchors and external-link routing.

Corrected:

- Encodes heading anchors without double-decoding or losing literal percent characters.
- Routes `mailto:` and other external schemes correctly.
- Separates file fragments from file paths safely.
- Preserves valid local-file and in-document navigation.

Regression coverage: `main-link-routing-failures.spec.ts` and `encoded-anchor-failure.spec.ts`.
