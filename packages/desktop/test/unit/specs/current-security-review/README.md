# Desktop security corrections

This group covers Electron hardening, shell and uploader IPC, and dependency advisories.

Corrected:

- Enforces hardened BrowserWindow web preferences.
- Validates shell targets and uploader inputs at the IPC boundary.
- Prevents unsafe command, path, and URL handling.
- Updates dependency overrides and the lockfile to patched versions required by the advisory audit.

Regression coverage: `browser-window-security-failures.spec.ts`, `shell-ipc-security-failures.spec.ts`, `uploader-security-failures.spec.ts`, and `dependency-advisory-failures.spec.ts`.
