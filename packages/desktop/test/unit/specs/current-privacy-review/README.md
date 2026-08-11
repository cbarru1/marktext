# Desktop privacy correction

This group covers information exposed to the renderer during boot.

Corrected:

- Replaced broad environment forwarding with an explicit allowlist.
- Prevents home-directory, PATH, and unrelated process environment values from reaching renderer code.
- Preserves only the environment values required by supported application behavior.

Regression coverage: `boot-info-environment-failures.spec.ts`.
