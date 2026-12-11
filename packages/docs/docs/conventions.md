---
title: Docs conventions
order: 1
---

# Docs conventions

Rules for repositories whose docs live **next to the code** and serve both people and AI agents. They are written for any repository: follow them by hand, or let `@mrmt/docs` and the `marmotte` scaffolding enforce what they can.

Each rule says how it is applied:

- **enforced**: the docs build fails or warns;
- **tooling**: `@mrmt/docs` does it for you;
- **convention**: written down, not checked.

Rules marked _planned_ are specified but not built yet.

## Principles

1. **The markdown on disk is the main copy.** Agents read files, not the built site. Every page makes sense as plain markdown; the site only adds rendering, navigation and checks.
2. **Point at code, don't copy it.** What can be read from the code (examples, signatures, options) is included or checked at build time, never pasted.
3. **Hide by folder, not by flag.** Where a page lives decides whether it can be public: a forgotten front matter key must not be enough to leak it.
4. **The build catches drift.** Dead links, unknown symbols and examples that no longer type-check fail (or warn in) the docs build.

## Layout

```
<package>/docs/
  index.md    what the package is, when to use it, its entry points
  *.md        handwritten pages, one topic per file
  dev/        internal pages: how the package is built, specs, decisions
  api/        generated API reference, only where it pays off (gitignored)
docs/         the site shell: home page and cross-cutting pages
AGENTS.md     a short pointer into the docs, not a copy of them
```

| Rule                                                                                                                        | Applied by                               |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| A package with markdown in its `docs/` folder is served at `/<package directory>/` (`/packages/vite/` for `packages/vite`). | tooling: [`workspaceDocs()`](./index.md) |
| Pages are read in place, never copied.                                                                                      | tooling                                  |
| READMEs, changelogs and sources are not pages.                                                                              | tooling                                  |
| An `index.md` per package.                                                                                                  | convention                               |
| One topic per file, named after it; a topic that grows becomes a folder with an `index.md`.                                 | convention                               |
| Front matter `title` (else the first heading) and `order` where the order matters.                                          | tooling: sidebar                         |
| Generated pages (`api/`) are gitignored and written by the package build.                                                   | convention                               |

## Agents

| Rule                                                                                                             | Applied by |
| ---------------------------------------------------------------------------------------------------------------- | ---------- |
| In the repository, agents read the markdown in the `docs/` folders, starting from `AGENTS.md`.                   | convention |
| The deployed site also serves the docs as markdown: `/llms.txt`, `/llms-full.txt` and a `.md` copy of each page. | tooling    |

## Links

| Rule                                                                                                                                    | Applied by                   |
| --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Link with **relative paths to the `.md` file** (`../../other/docs/page.md#anchor`): they work on disk, on the git host and on the site. | tooling: mapped to site URLs |
| No site-absolute links (`/other/page`): they break on disk.                                                                             | convention                   |
| No dead links.                                                                                                                          | enforced (VitePress)         |
| Don't link to generated pages from pages meant to be read without a build: they don't exist on a fresh checkout.                        | convention                   |

## Code in the docs

| Rule                                                                                                                | Applied by          |
| ------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Short examples are type-checked code blocks.                                                                        | enforced, _planned_ |
| Longer examples are included from real, tested files (`<<< ../src/foo.example.ts#region`).                          | tooling (VitePress) |
| Symbols are referenced as links to their source file: `[Lib()](../src/lib.ts#Lib)`. Unknown symbols fail the build. | enforced, _planned_ |
| Option lists come from the doc comments (`[Options](../src/lib.ts#Options "embed")`), not retyped.                  | tooling, _planned_  |

## Public and internal pages

| Rule                                                                                  | Applied by          |
| ------------------------------------------------------------------------------------- | ------------------- |
| Pages under a `dev/` folder are internal: they are left out of the public build.      | tooling, _planned_  |
| Internal pages link to public ones rather than repeat them.                           | convention          |
| A public page linking to an internal one is a warning, and the link is not published. | enforced, _planned_ |

## Packages with their own site

| Rule                                                                                                                | Applied by         |
| ------------------------------------------------------------------------------------------------------------------- | ------------------ |
| A docs folder with its own `.vitepress/` is a separate site; the root site builds it under `/<package directory>/`. | tooling, _planned_ |
| Links between sites are written like any other relative link and resolved to the right site.                        | tooling, _planned_ |
