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

export default defineConfig({
  extends: await workspaceDocs({ sections: { "packages/core": { order: -1 } } }),
  title: "my monorepo",
  // your own options, merged on top
  themeConfig: { search: { provider: "local" } },
});
```

- Packages are discovered from the workspace definition by _providers_: `nodeProvider` (npm and pnpm workspaces, through [`@manypkg/get-packages`](https://github.com/Thinkmanager/manypkg)) and `uvProvider` (`[tool.uv.workspace]` members of a `pyproject.toml`). Both run by default; pass `providers` to choose. Every package with markdown in its `docs/` folder is served at `/<package directory>/` (`/packages/vite/` for `packages/vite`), and the shell folder (`docs/` by default) at `/`.
- Pages are **read in place**: nothing is copied, so the files stay where agents and contributors look for them.
- **Relative `.md` links work on disk and on the site**, including across packages (`../../vite/docs/lib.md`): they are resolved from the real source file and mapped to site URLs.
- It adds a **Packages** nav dropdown and one sidebar per package. A package is labelled with the title of its `index.md` (front matter `title`, else the first `#` heading, else the directory name) and listed alphabetically; `sections` overrides the label and the `order` (lowest first, `0` when unset, like the sidebar), so you only set what you want to change.
- It generates the `srcExclude` that keeps READMEs, changelogs and sources out of the site.
- In the dev server, VitePress restarts (debounced) when pages are added or removed or when a title changes, so the sidebars stay current ([details](../../vitepress-plugin-sidebar/docs/index.md#dev-server)).

To get this config scaffolded, use [`Docs({ workspace: true })`](../../vite/docs/docs.md#monorepo-mode) from `@mrmt/vite`.

Options: `root`, `shell` (site shell folder, default `docs`), `docsDir` (default `docs`), `sections` (per-section `order` and `title` overrides), `navText`, `exclude` (extra `srcExclude` globs), `providers` and `restart` (`false`, or `{ debounce }`). Pass the result to VitePress's [`extends`](https://vitepress.dev/reference/site-config#extends) (needs VitePress 2.0.0-alpha.19 or later, the first version that runs both configs' `markdown.config` hooks; older ones let yours replace the link rule): your config is merged on top (objects deeply, arrays appended, so your own `nav` items come after the **Packages** dropdown, and your `markdown.config` or Vite plugins run in addition to ours).

Inside a package's sidebar, handwritten pages come first (sorted by the optional `order` front matter), then the generated `api/` folder, and a package's own `index.md` is listed as its landing page.
