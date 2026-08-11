# Desktop history corrections

This group covers the relationship between editor history and saved state.

Corrected:

- Tracks the saved Markdown baseline independently from transient undo history.
- Recomputes dirty state correctly after undo and redo.
- Prevents a history transition from falsely marking changed content as saved.

Regression coverage: `dirty-state-history-failures.spec.ts`.
