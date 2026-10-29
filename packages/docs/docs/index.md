---
title: Docs
---

# Docs

`@mrmt/docs` builds one [VitePress](https://vitepress.dev) site for a monorepo whose packages keep their docs **next to their code**, and enforces the [docs conventions](./conventions.md). The sidebar comes from [`@mrmt/vitepress-plugin-sidebar`](../../vitepress-plugin-sidebar/docs/index.md).

```sh
npm install --save-dev @mrmt/docs vitepress
```

## `workspaceDocs()`

Returns the VitePress config pieces for the site:

```ts
// docs/.vitepress/config.ts
import { defineConfig } from "vitepress";
import { workspaceDocs } from "@mrmt/docs";

export default async () => {
  const workspace = await workspaceDocs({ order: ["core", "cli"] });
  return defineConfig({
    title: "my monorepo",
    ...workspace,
    themeConfig: { ...workspace.themeConfig /* your own options */ },
  });
};
```

- Packages are discovered from the workspace definition (npm and pnpm workspaces, through [`@manypkg/get-packages`](https://github.com/Thinkmanager/manypkg)). Every package with markdown in its `docs/` folder is served at `/<package directory name>/`, and the shell folder (`docs/` by default) at `/`.
- Pages are **read in place**: nothing is copied, so the files stay where agents and contributors look for them.
- **Relative `.md` links work on disk and on the site**, including across packages (`../../vite/docs/lib.md`): they are resolved from the real source file and mapped to site URLs.
- It adds a **Packages** nav dropdown and one sidebar per package, and generates the `srcExclude` that keeps READMEs, changelogs and sources out of the site.
- In the dev server, VitePress restarts (debounced) when pages are added or removed or when a title changes, so the sidebars stay current ([details](../../vitepress-plugin-sidebar/docs/index.md#dev-server)).

To get this config scaffolded, use [`Docs({ workspace: true })`](../../vite/docs/docs.md#monorepo-mode) from `@mrmt/vite`.

Options: `root`, `shell` (site shell folder, default `docs`), `docsDir` (default `docs`), `order` (package directories listed first), `navText`, `exclude` (extra `srcExclude` globs) and `restart` (`false`, or `{ debounce }`). The result is meant to be spread: if you set `themeConfig`, `markdown`, `vite` or `rewrites` yourself, merge them by hand.

Inside a package's sidebar, handwritten pages come first (sorted by the optional `order` front matter), then the generated `api/` folder, and a package's own `index.md` is listed as its landing page.
