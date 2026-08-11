# Clipboard correctness corrections

This group covers copy-mode cleanup and asynchronous paste recovery.

Corrected:

- Restores normal copy mode even when the browser copy command throws.
- Falls through to ordinary text paste when native image probing fails.
- Captures the paste-time cursor before asynchronous work.
- Recovers from unreadable bitmap data and failed image actions without leaving loading placeholders.

Regression coverage: `copy-mode-reset-failure.spec.ts`, `paste-probe-failures.spec.ts`, and `image-paste-recovery-failures.spec.ts`.
