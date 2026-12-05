---
"@mrmt/docs": minor
"@mrmt/vite": minor
"@mrmt/vitepress-plugin-sidebar": minor
"marmotte": minor
---

Add `@mrmt/docs`: `workspaceDocs()` discovers npm, pnpm and uv packages and serves each one's `docs/` folder at its directory path (`/packages/vite/`). It lists the packages in the nav and the shell sidebar, and resolves relative `.md` links across packages. Use it as VitePress's `extends` (VitePress 2.0.0-alpha.19 or later). The monorepo docs scaffold of `@mrmt/vite` generates it.

Every published package has a README pointing to the docs site. Generated file headers name the package that generated them.
