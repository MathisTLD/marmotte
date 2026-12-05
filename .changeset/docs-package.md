---
"@mrmt/docs": minor
"@mrmt/vite": minor
"@mrmt/vitepress-plugin-sidebar": minor
"marmotte": minor
---

Add `@mrmt/docs`: `workspaceDocs()` (moved out of `@mrmt/vitepress-plugin-sidebar`) discovers npm, pnpm and uv packages, lists them in the nav and the shell sidebar, and resolves relative `.md` links across packages. The config is meant to be used as VitePress's `extends` (VitePress 2.0.0-alpha.19 or later). The monorepo docs scaffold of `@mrmt/vite` now generates it.

**Breaking:** `workspaceDocs` and the `@mrmt/vitepress-plugin-sidebar/workspace` entry are gone: import `workspaceDocs` from `@mrmt/docs`. `marmotte/api` is the programmatic entry point of the CLI package.

Generated file headers now name the package that generated them (`@mrmt/vite`), not `@mrmt/utils`.
