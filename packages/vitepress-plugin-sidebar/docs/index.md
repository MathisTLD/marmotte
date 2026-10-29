---
title: Sidebar
---

# Sidebar

`@mrmt/vitepress-plugin-sidebar` builds a [VitePress](https://vitepress.dev) sidebar automatically from the docs directory tree (it wraps [`vitepress-sidebar`](https://vitepress-sidebar.cdget.com/), whose exports it re-exports). For one site assembling the docs of every package in a monorepo, see [`@mrmt/docs`](../../docs/docs/index.md), which builds on it.

```sh
npm install --save-dev @mrmt/vitepress-plugin-sidebar
```

## Sidebar for a single site

The default config uses `generateSidebar` from `vitepress-sidebar` to build the sidebar automatically from the docs directory tree. No manual sidebar config needed.

```ts
import { generateSidebar } from "@mrmt/vitepress-plugin-sidebar";

const sidebar = generateSidebar({
  documentRootPath: "docs",
  collapsed: true,
  useFolderTitleFromIndexFile: true,
  useTitleFromFrontmatter: true,
});
```

The default export is a Vite plugin doing the same at config time, which is what the scaffolded `docs/.vitepress/config.ts` uses:

```ts
import Sidebar from "@mrmt/vitepress-plugin-sidebar";

export default defineConfig({ vite: { plugins: [Sidebar()] } });
```

Import the CSS for indented groups in your theme: `import "@mrmt/vitepress-plugin-sidebar/indent.css"`.

## Dev server

The sidebar is computed when the VitePress config is evaluated, so in `vitepress dev` it would go stale when you add or remove pages or retitle one. The `Sidebar()` plugin (and `workspaceDocs()` from `@mrmt/docs`) therefore restart VitePress for you, **debounced** (500 ms by default), when:

- a page is added or removed in the docs folders;
- an edit changes what the sidebar shows: the front matter `title` or `order`, or the first `#` heading.

Edits to the body of a page don't restart anything (normal hot reload). Disable it with `restart: false`, or tune it with `restart: { debounce: 1000 }`: as the second argument of `Sidebar(options, restart)`, or in `workspaceDocs({ restart })`.

Restarting works by touching the VitePress config file, which VitePress already watches. Regenerating a package's `docs/api` (a build in watch mode) adds and removes many pages at once, which the debounce turns into a single restart. Configs that generate the sidebar themselves can reuse the same behaviour: the package exports `restartOnPageChanges(dirs, options)`, a Vite plugin.

See also [how this repository organises its docs](../../../docs/dev/documentation/index.md).
