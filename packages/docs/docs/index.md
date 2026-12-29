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

- Packages are discovered from the workspace definition by _providers_: `nodeProvider` (npm and pnpm workspaces, through [`@manypkg/get-packages`](https://github.com/Thinkmanager/manypkg)) and `uvProvider` (`[tool.uv.workspace]` members of a `pyproject.toml`). Both run by default; pass `providers` to choose. A custom provider implements `WorkspaceProvider` (`discoverAll` and `findDocs`, returning `slug: dir` and `link: /${dir}/${page}`); the package exports that type with `DocsPackage`, `ResolvedPackage` and the `hasMarkdown`, `firstPage` and `posix` helpers. Every package with markdown in its `docs/` folder is served at `/<package directory>/` (`/packages/vite/` for `packages/vite`), and the shell folder (`docs/` by default) at `/`.
- Pages are **read in place**: nothing is copied, so the files stay where agents and contributors look for them.
- **Relative `.md` links work on disk and on the site**, including across packages (`../../vite/docs/lib.md`): they are resolved from the real source file and mapped to site paths before VitePress (and any other plugin) reads the page.
- It adds a **Packages** nav dropdown and one sidebar per package. A package is labelled with the title of its `index.md` (front matter `title`, else the first `#` heading, else the directory name) and listed alphabetically; `sections` overrides the label and the `order` (lowest first, `0` when unset, like the sidebar), so you only set what you want to change.
- It generates the `srcExclude` that keeps READMEs, changelogs and sources out of the site.
- **Agents get the docs as markdown**: the site publishes [`/llms.txt`](https://llmstxt.org) (an index of the pages), `/llms-full.txt` (every page in one file) and a `.md` copy of each page (`/packages/vite/lib.md`), through [vitepress-plugin-llms](https://github.com/okineadev/vitepress-plugin-llms). Links in them point to the other markdown copies. Inside the repository, agents read the `docs/` folders directly; these files are for agents that only have the deployed site.
- In the dev server, VitePress restarts (debounced) when pages are added or removed or when a title changes, so the sidebars stay current ([details](../../vitepress-plugin-sidebar/docs/index.md#dev-server)).

### Folders that aren't packages

`dirProvider(dir)` makes every immediate subdirectory of `dir` a unit, for repositories whose docs live next to things that aren't workspace packages, such as `services/<name>/` or `examples/<name>/`:

```ts
import { dirProvider, workspaceDocs } from "@mrmt/docs";

export default defineConfig({
  extends: await workspaceDocs({ providers: [dirProvider("services")] }),
});
```

`services/api/docs/` is then served at `/services/api/`, and the other files of every unit (configs, READMEs, nested checkouts) are left out of the site. `dir` is relative to the root (`services`, `infra/services`) or absolute, and must be inside the root: VitePress serves one source folder. A missing folder has no units, so the site still builds. Dot-directories and `node_modules` are skipped. Combine it with the other providers (`[nodeProvider, dirProvider("services")]`); two units served at the same path are an error.

To get this config scaffolded, use [`Docs({ workspace: true })`](../../vite/docs/docs.md#monorepo-mode) from `@mrmt/vite`.

Options: `root`, `shell` (site shell folder, default `docs`), `docsDir` (default `docs`), `sections` (per-section `order` and `title` overrides), `navText`, `exclude` (extra `srcExclude` globs), `providers`, `restart` (`false`, or `{ debounce }`) and `llms` (vitepress-plugin-llms options, or `false`). Pass the result to VitePress's [`extends`](https://vitepress.dev/reference/site-config#extends): your config is merged on top (objects deeply, arrays appended, so your own `nav` items come after the **Packages** dropdown, which is left out, with its sidebar group, when no package has docs, and your `markdown.config` or Vite plugins run in addition to ours).

Inside a package's sidebar, handwritten pages come first (sorted by the optional `order` front matter), then the generated `api/` folder, and a package's own `index.md` is listed as its landing page.
