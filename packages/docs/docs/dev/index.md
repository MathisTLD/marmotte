---
title: Development
---

# Development

Specs for the parts of the [docs conventions](../conventions.md) that `@mrmt/docs` doesn't enforce yet.

| Page                                    | Covers                                                            | Status  |
| --------------------------------------- | ----------------------------------------------------------------- | ------- |
| [Code references](./code-references.md) | type-checked examples, included code, symbol links, embedded docs | planned |
| [Visibility](./visibility.md)           | public vs internal (`dev/`) docs, two builds                      | planned |
| [Sub-sites](./sub-sites.md)             | packages with their own site, also mounted in the root site       | planned |

Order of work: visibility, then sub-sites, then symbol links (TypeScript `locate`, source links, `describe` and embeds, then Python). Later: inventories, a docs MCP, docs in npm tarballs. Done: `llms.txt` (vitepress-plugin-llms).
