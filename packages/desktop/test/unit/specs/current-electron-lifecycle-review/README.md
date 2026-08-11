# Electron lifecycle corrections

This group covers application, window, and updater lifecycle behavior.

Corrected:

- Keeps the application alive on macOS after the last window closes.
- Resets updater state after errors so later checks can run.
- Avoids forcing application shutdown merely because an update download completed.

Regression coverage: `updater-lifecycle-failures.spec.ts` and `macos-window-lifecycle-failure.spec.ts`.
