# Session lifecycle corrections

This group covers startup, shutdown, and restored-session state.

Corrected:

- Flushes active editor content before session persistence.
- Restores current tabs and project state in a deterministic order.
- Avoids stale session data replacing newer renderer state during lifecycle transitions.

Regression coverage: `session-lifecycle-failures.spec.ts`.
