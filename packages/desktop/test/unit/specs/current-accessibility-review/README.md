# Accessibility corrections

This group covers keyboard and screen-reader behavior in the desktop renderer.

Corrected:

- Added tab-list, tab, selected-state, and keyboard navigation semantics.
- Made tab close, new-file, search toggles, and disclosure controls focusable and operable from the keyboard.
- Added accessible names to icon-only controls.
- Exposed the command palette as a combobox with listbox and active-option relationships.

Regression coverage: `accessibility-failures.spec.ts`.
