# Project filesystem synchronization corrections

This group covers project-tree consistency while files change on disk.

Corrected:

- Keeps open tabs and project-tree nodes synchronized across rename, move, and delete events.
- Uses normalized path identity when matching filesystem updates.
- Avoids stale selections and duplicate tree entries after watcher events.

Regression coverage: `project-sync-failures.spec.ts`.
