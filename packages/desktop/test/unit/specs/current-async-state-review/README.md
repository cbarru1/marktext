# Asynchronous state corrections

This group covers races between renderer state and asynchronous main-process work.

Corrected:

- Prevented stale command-center and quick-open results from replacing newer state.
- Made save acknowledgements apply only to the matching file revision.
- Prevented delayed language loading from overwriting a newer locale selection.

Regression coverage: `command-center-race-failure.spec.ts`, `save-ack-race-failures.spec.ts`, `quick-open-state-failure.spec.ts`, and `i18n-race-failure.spec.ts`.
