import { getPackages } from "@manypkg/get-packages";
import { basename, join, relative, resolve } from "node:path";
import type { WorkspaceProvider, ResolvedPackage, DocsPackage } from "./index.js";
import { hasMarkdown, firstPage, posix } from "./index.js";

export const nodeProvider: WorkspaceProvider = {
  async discoverAll(root) {
    const { packages } = await getPackages(root ?? process.cwd());
    return packages.map((pkg) => ({
      name: pkg.packageJson.name,
      dir: posix(relative(root, pkg.dir)),
    }));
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
