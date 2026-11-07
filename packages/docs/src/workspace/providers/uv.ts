import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import type { WorkspaceProvider, ResolvedPackage, DocsPackage } from "./index.js";
import { hasMarkdown, firstPage, posix } from "./index.js";

/** Minimal parser for `[tool.uv.workspace]` members in a `pyproject.toml`. */
function readUvWorkspaceMembers(root: string): string[] {
  const path = join(root, "pyproject.toml");
  if (!existsSync(path)) return [];
  const raw = readFileSync(path, "utf8");
  const lines = raw.split("\n");
  let inSection = false;
  const members: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("[tool.uv.workspace]")) {
      inSection = true;
      continue;
    }
    if (inSection) {
      if (trimmed.startsWith("[")) break;
      const m = trimmed.match(/^members\s*=\s*\[(.*)\]/);
      if (m) {
        const items = m[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
        members.push(...items);
      }
    }
  }
  return members;
}

export const uvProvider: WorkspaceProvider = {
  async discoverAll(root) {
    const members = readUvWorkspaceMembers(root);
    const result: ResolvedPackage[] = [];
    for (const member of members) {
      const memberDir = join(root, member);
      if (!existsSync(join(memberDir, "pyproject.toml"))) continue;
      const raw = readFileSync(join(memberDir, "pyproject.toml"), "utf8");
      const nameMatch = raw.match(/name\s*=\s*["']([^"']+)["']/);
      if (nameMatch) {
        result.push({ dir: posix(relative(root, memberDir)), name: nameMatch[1] });
      }
    }
    return result;
  },
  async findDocs(root, docsDir = "docs") {
    const all = await this.discoverAll(root);
    return all
      .filter(({ dir }) => hasMarkdown(join(root, dir, docsDir)))
      .map(({ dir, name }) => {
        const slug = basename(dir);
        const page = firstPage(join(root, dir, docsDir));
        return { slug, name, dir, link: `/${slug}/${page}` };
      });
  },
};
