# @mrmt/docs

## 0.7.2

### Patch Changes

- f3ab092: Add `dirProvider(dir)`: serve the docs of every subdirectory of a folder that isn't a workspace package (`services/<name>/docs/` at `/services/<name>/`). Folders holding packages can now be nested (`infra/services`), and two units served at the same path are an error.

## 0.7.1

### Patch Changes

- 16fba67: Export `WorkspaceProvider`, `DocsPackage`, `ResolvedPackage` and the `hasMarkdown`, `firstPage` and `posix` helpers, so custom providers can be written and typed. Leave out the Packages nav dropdown and sidebar group when no package has docs.

## 0.7.0

### Minor Changes

- 3b52fe5: Add `@mrmt/docs`: `workspaceDocs()` discovers npm, pnpm and uv packages and serves each one's `docs/` folder at its directory path (`/packages/vite/`). It lists the packages in the nav and the shell sidebar, and resolves relative `.md` links across packages. Sections are labelled from their index page title, and the `sections` option overrides their order and title. The site also serves `/llms.txt`, `/llms-full.txt` and a markdown copy of each page for agents (vitepress-plugin-llms; opt out with `llms: false`). Use it as VitePress's `extends` (VitePress 2.0.0-alpha.19 or later). The monorepo docs scaffold of `@mrmt/vite` generates it.

  `@mrmt/vite` adds `PackageMeta()`, a plugin that injects the package name and version as typed `import.meta.env` constants at build time.

  Every published package has a README pointing to the docs site. The code is now licensed MIT. Generated file headers name the package that generated them.

### Patch Changes

- Updated dependencies [3b52fe5]
  - @mrmt/vitepress-plugin-sidebar@0.7.0
