# IPC validation corrections

This group covers validation at desktop main-process IPC boundaries.

Corrected:

- Validates ripgrep requests before spawning a process.
- Rejects malformed data-center preference updates atomically.
- Prevents partial state mutation when a batched IPC request contains an invalid value.

Regression coverage: `ripgrep-ipc-failures.spec.ts` and `data-center-ipc-failure.spec.ts`.
