# Filesystem safety corrections

This group covers safe IPC file access and image storage.

Corrected:

- Validates filesystem IPC arguments and rejects unsafe or malformed operations.
- Keeps image writes within the intended destination.
- Normalizes extensions and paths without escaping authorized roots.
- Handles image-storage failures without silently losing content.

Regression coverage: `fs-ipc-safety-failures.spec.ts` and `image-storage-failures.spec.ts`.
