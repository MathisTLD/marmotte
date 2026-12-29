import { existsSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

/** A package discovered by a provider */
export interface ResolvedPackage {
  /** directory relative to the root, posix separators */
  dir: string;
  /** package name (e.g. `@mrmt/vite` or `mrmt-python-lib`) */
  name: string;
}

/** A package that has docs (includes first page info) */
export interface DocsPackage extends ResolvedPackage {
  /** URL path of the package docs: its directory, e.g. `packages/vite-ui` */
  slug: string;
  /** first page of the package docs, as a site URL */
  link: string;
}

/** A provider that discovers packages from a workspace definition */
export interface WorkspaceProvider {
  /** All packages (docs or not) managed by this provider */
  discoverAll(root: string): Promise<ResolvedPackage[]>;
  /** Packages that have a `docs/` folder (defaults to "docs") */
  findDocs(root: string, docsDir?: string): Promise<DocsPackage[]>;
}

/** Normalize path separators to posix */
export const posix = (path: string) => path.split(sep).join("/");

/** Check if a directory has any markdown files */
export function hasMarkdown(dir: string): boolean {
  if (!existsSync(dir)) return false;
  return readdirSync(dir, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? entry.name !== "node_modules" && hasMarkdown(join(dir, entry.name))
      : entry.name.endsWith(".md"),
  );
}

/** `index.md` if there is one, else the first markdown file found (sorted) */
export function firstPage(docs: string): string {
  if (existsSync(join(docs, "index.md"))) return "";
  const walk = (dir: string, prefix: string): string | undefined => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (entry.isDirectory()) {
        const found = walk(join(dir, entry.name), `${prefix}${entry.name}/`);
        if (found !== undefined) return found;
      } else if (entry.name.endsWith(".md")) {
        return `${prefix}${entry.name === "index.md" ? "" : entry.name.slice(0, -3)}`;
      }
    }
  };
  return walk(docs, "") ?? "";
}

export { nodeProvider } from "./node.js";
export { uvProvider } from "./uv.js";
export { dirProvider } from "./dir.js";
