# Keyboard command corrections

This group covers keyboard-layout listeners and default accelerator conflicts.

Corrected:

- Removes keyboard-layout listeners without recursive re-entry.
- Eliminates reserved and conflicting default key combinations.
- Keeps quick-open and print accelerators unambiguous across Windows and Linux.

Regression coverage: `layout-listener-removal-failure.spec.ts` and `default-keybinding-failures.spec.ts`.
