# Import and export corrections

This group covers file filters, extension handling, Pandoc flows, and PDF export options.

Corrected:

- Treats supported file extensions case-insensitively.
- Uses the correct import/export extensions and conversion arguments.
- Preserves PDF page sizes and related export options.
- Handles missing conversion tools and unsupported formats safely.

Regression coverage: `file-flow-failures.spec.ts` and `file-extension-failures.spec.ts`.
