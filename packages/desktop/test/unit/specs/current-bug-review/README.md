# Desktop editor bug corrections

This group covers high-impact editor-store and close/save defects.

Corrected:

- Flushes the active editor state before close and preserves unsaved state correctly.
- Propagates save failures instead of closing a document after a failed write.
- Keeps tab identity, dirty state, and close behavior consistent across editor-store transitions.

Regression coverage: `editor-store-failures.spec.ts` and `close-save-failure.spec.ts`.
