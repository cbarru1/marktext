# Ribbon and navigation redesign

This group covers the desktop editor's Word-style application chrome.

Changed:

- Replaces the hamburger application-menu trigger with File, Home, Insert, and View ribbon tabs.
- Routes ribbon buttons through the existing MarkText command center so keyboard and menu behavior remain consistent.
- Adds a command search entry point directly to the ribbon.
- Converts the left sidebar into a titled Navigation pane with Files, Outline, and Search views.
- Provides separate collapse and close controls while retaining the resizable expanded width.
- Keeps a compact navigation rail available after the pane is collapsed.

Regression coverage: `ribbon-command-model.spec.ts`.
