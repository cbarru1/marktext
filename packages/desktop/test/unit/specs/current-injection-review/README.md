# Desktop injection correction

This group covers unsafe locale-path construction.

Corrected:

- Validates requested locale identifiers before resolving locale files.
- Prevents path traversal through the i18n IPC surface.
- Keeps supported locale loading behavior unchanged.

Regression coverage: `i18n-path-injection-failure.spec.ts`.
