# Windows packaging fixes

## Ripgrep platform binary

The Windows x64 ripgrep package is now a direct optional dependency of the
desktop application. pnpm 10 does not preserve transitive platform-specific
optional dependencies for packaging, which caused installed builds to fail at
startup because `@vscode/ripgrep-win32-x64` was absent.

Declaring the binary directly ensures electron-builder includes it in the
Windows x64 application archive. A packaged build should be checked by opening
a Markdown file with the installed application, not only by launching the
development build.
