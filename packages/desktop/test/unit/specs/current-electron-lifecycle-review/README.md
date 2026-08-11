# Electron lifecycle corrections

This group covers application, window, and updater lifecycle behavior.

Corrected:

- Keeps the application alive on macOS after the last window closes.
- Resets updater state after errors so later checks can run.
- Avoids forcing application shutdown merely because an update download completed.
- Creates the first window even when Electron becomes ready during application initialization.

Regression coverage: `updater-lifecycle-failures.spec.ts`, `macos-window-lifecycle-failure.spec.ts`, and `app-ready-race-failure.spec.ts`.
