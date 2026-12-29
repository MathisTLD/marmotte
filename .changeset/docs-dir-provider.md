---
"@mrmt/docs": patch
---

Add `dirProvider(dir)`: serve the docs of every subdirectory of a folder that isn't a workspace package (`services/<name>/docs/` at `/services/<name>/`). Folders holding packages can now be nested (`infra/services`), and two units served at the same path are an error.
