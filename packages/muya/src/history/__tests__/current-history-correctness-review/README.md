# Muya history correctness corrections

This group covers transactional undo and redo replay.

Corrected:

- Leaves an undo entry on the undo stack when applying it fails.
- Leaves a redo entry on the redo stack when applying it fails.
- Rolls back the destination stack and history timing state before rethrowing replay errors.

Regression coverage: `replay-rollback-failures.spec.ts`.
