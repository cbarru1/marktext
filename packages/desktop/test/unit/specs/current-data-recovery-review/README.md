# Data recovery corrections

This group covers restoration of editor sessions after restart or interruption.

Corrected:

- Restores tabs and current-file state without losing unsaved document metadata.
- Preserves recoverable content and applies restored options consistently.
- Avoids replacing restored dirty content with stale on-disk state.

Regression coverage: `editor-restore-failures.spec.ts`.
