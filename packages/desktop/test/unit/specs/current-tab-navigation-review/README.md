# Tab navigation corrections

This group covers path identity, index switching, and selection after closing tabs.

Corrected:

- Matches tab paths using normalized platform-aware identity.
- Switches directly by index even when no current tab is set.
- Selects the correct adjacent survivor after multi-tab close operations.
- Keeps tab ID-to-index mappings synchronized.

Regression coverage: `tab-navigation-failures.spec.ts`.
