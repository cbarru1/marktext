# Cross-platform corrections

This group covers behavior that differed across Windows, Linux, and preload environments.

Corrected:

- Detects Windows executable extensions without case sensitivity errors.
- Exposes native path separators from preload using the boot platform.
- Writes Linux clipboard file paths as valid URI-list entries.

Regression coverage: `windows-executable-detection-failure.spec.ts`, `preload-path-separator-failure.spec.ts`, and `linux-clipboard-path-failure.spec.ts`.
