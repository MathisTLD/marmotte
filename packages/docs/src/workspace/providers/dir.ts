import { existsSync, readdirSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import type { WorkspaceProvider } from "./index.js";
import { firstPage, hasMarkdown, posix } from "./index.js";

/**
 * Provider for a folder of units that are not workspace packages, such as `services/<name>/`: every immediate subdirectory of `dir` is a unit, served at its path from
 * the root (`/services/api/`). `dir` is relative to the root (`services`, `infra/services`)
 * or absolute, and must be inside the root. A missing folder has no units.
 */
export function dirProvider(dir: string): WorkspaceProvider {
  const resolveDir = (root: string) => {
    const rel = posix(relative(root, resolve(root, dir)));
    if (!rel || rel === ".." || rel.startsWith("../") || isAbsolute(rel))
      throw new Error(`dirProvider: "${dir}" must be a folder inside the root (${root})`);
    return rel;
  };
  return {
    async discoverAll(root) {
      const base = resolveDir(root);
      if (!existsSync(join(root, base))) return [];
      return readdirSync(join(root, base), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .filter(({ name }) => !name.startsWith(".") && name !== "node_modules")
        .map(({ name }) => ({ name, dir: `${base}/${name}` }));
    },
    async findDocs(root, docsDir = "docs") {
      return (await this.discoverAll(root))
        .filter(({ dir }) => hasMarkdown(join(root, dir, docsDir)))
        .map(({ dir, name }) => ({
          slug: dir,
          name,
          dir,
          link: `/${dir}/${firstPage(join(root, dir, docsDir))}`,
        }));
    },
  };
}
