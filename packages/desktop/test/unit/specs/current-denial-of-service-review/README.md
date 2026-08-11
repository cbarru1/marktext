# Resource-exhaustion corrections

This group covers unbounded retention and process-resource risks.

Corrected:

- Prunes stale file-watcher retention state.
- Bounds ripgrep execution and validates resource-related inputs.
- Ensures spawned search processes are cleaned up safely.

Regression coverage: `watcher-retention-failure.spec.ts` and `ripgrep-resource-failures.spec.ts`.
