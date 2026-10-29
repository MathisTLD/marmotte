---
title: Documentation
---

# Documentation

This repository follows the [docs conventions](../../../packages/docs/docs/conventions.md) of `@mrmt/docs`: read them before writing docs. This page only lists what is specific to marmotte.

- **Site shell:** `docs/` (home page, guides, and this contributor section).
- **Config:** `docs/.vitepress/config.ts` is written by hand. It spreads [`workspaceDocs()`](../../../packages/docs/docs/index.md) and adds search, the version link and the edit links.
- **Generated API reference:** only `@mrmt/vite` and `@mrmt/vite-ui` have one (`docs/api/`, written by `vp run build`, see [Build system](../build-system.md#api-reference)). The other packages rely on their handwritten pages and on the JSDoc shipped in their `.d.ts` files.
- **Tasks:** `vp run docs` (dev server) and `vp run build:docs` depend on the package builds, because the config imports the built `@mrmt/docs` and the API references come from the builds. Generated API pages are refreshed only by a package build (`vp run build`, or `vp pack --watch` in the package).
- **Deployment:** marmotte is open source, so its `dev/` pages are published too. The site is deployed to GitHub Pages from `main`.
- **What `@mrmt/docs` doesn't do yet** is specified in its [development pages](../../../packages/docs/docs/dev/index.md).
