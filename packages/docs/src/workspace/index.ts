// VitePress config for monorepos where each package keeps its docs next to its code
// (`packages/<pkg>/docs/**`) and one site aggregates them. Pages are read in place (no copy),
// served under `/<package dir name>/`. Discovers npm, pnpm and uv (Python) packages.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import {
  generateSidebar,
  restartOnPageChanges,
  type RestartOptions,
  type VitePressSidebarOptions,
} from "@mrmt/vitepress-plugin-sidebar";
import type { DefaultTheme, UserConfig } from "vitepress";
import { nodeProvider, uvProvider } from "./providers/index.js";
import type { DocsPackage, ResolvedPackage, WorkspaceProvider } from "./providers/index.js";
import { hasMarkdown, firstPage, posix } from "./providers/index.js";

export interface WorkspaceDocsOptions {
  /** Monorepo root. Defaults to the workspace root found from `process.cwd()`. */
  root?: string;
  /** The site shell (home page, cross-cutting docs), relative to `root`. @default "docs" */
  shell?: string;
  /** Docs folder inside each package. @default "docs" */
  docsDir?: string;
  /** Package directory names listed first in the nav, in this order. Others follow alphabetically. */
  order?: string[];
  /** Label of the nav dropdown listing the packages. @default "Packages" */
  navText?: string;
  /** Extra `srcExclude` globs (relative to `root`). */
  exclude?: string[];
  /**
   * Dev server: restart VitePress (debounced) when pages are added or removed, or when an edit
   * changes a page title or order, so the sidebar stays up to date. `false` to disable.
   * @default true
   */
  restart?: boolean | RestartOptions;
  /** Providers to use. Defaults to `[nodeProvider, uvProvider]`. Pass `[]` for no providers. */
  providers?: WorkspaceProvider[];
}

type MarkdownConfig = NonNullable<NonNullable<UserConfig["markdown"]>["config"]>;

/** `srcExclude` can't express "everything but these folders" (negated globs don't work), so
 * list what to leave out: for the root and for every workspace package, all entries but the
 * docs folders (READMEs, changelogs, sources, ...).
 */
function excludes(root: string, shell: string, packageDirs: string[], docsDir: string) {
  const out = new Set<string>(["**/node_modules/**"]);
  const excludeEntries = (dir: string, keep: (name: string) => boolean) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (entry.name.startsWith(".") || keep(entry.name)) continue;
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      out.add(entry.isDirectory() ? `${path}/**` : path);
    }
  };
  const groups = new Set(packageDirs.map((dir) => dirname(dir)).filter((dir) => dir !== "."));
  // root: keep the shell and the folders holding packages
  excludeEntries("", (name) => name === shell || groups.has(name));
  for (const group of groups) {
    // packages folder: keep package folders only
    excludeEntries(group, (name) => packageDirs.includes(`${group}/${name}`));
  }
  // inside each package: keep the docs folder only
  for (const dir of packageDirs) excludeEntries(dir, (name) => name === docsDir);
  return [...out];
}

/**
 * VitePress config pieces for a monorepo whose packages keep their docs next to its code.
 *
 * - every workspace package (npm, pnpm and uv workspaces) with markdown
 *   in its `docs/` folder is served at `/<package dir name>/`
 * - the shell folder (default `docs/`) is served at `/`
 * - relative links between `.md` files work on disk **and** on the site, so people and agents can
 *   follow them without the built site (`../../vite/docs/lib.md`)
 * - a nav dropdown and one sidebar per package
 *
 * ```ts
 * // docs/.vitepress/config.ts
 * export default async () =>
 *   defineConfig({ title: "my monorepo", ...(await workspaceDocs()) });
 * ```
 *
 * ponytail: spread it, don't merge: if you set `themeConfig`, `markdown`, `vite` or `rewrites`
 * yourself, merge with the returned values by hand.
 */
export async function workspaceDocs(options: WorkspaceDocsOptions = {}) {
  const {
    shell = "docs",
    docsDir = "docs",
    navText = "Packages",
    order = [],
    providers = [nodeProvider, uvProvider],
  } = options;
  const root = resolve(options.root ?? process.cwd());

  // discover packages from all providers
  const allPackages = (await Promise.all(providers.map((p) => p.discoverAll(root)))).flat();
  const docsPackages = (await Promise.all(providers.map((p) => p.findDocs(root, docsDir)))).flat();

  // deduplicate by dir (a package could be in both npm/pnpm and uv)
  const seen = new Set<string>();
  const uniqueDocsPackages: DocsPackage[] = [];
  for (const pkg of docsPackages) {
    if (!seen.has(pkg.dir)) {
      seen.add(pkg.dir);
      uniqueDocsPackages.push(pkg);
    }
  }

  const sorted = uniqueDocsPackages.sort((a, b) => {
    const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
    return rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug);
  });

  /** absolute path of a source file -> site URL (mirrors `rewrites`) */
  const toUrl = (file: string): string | undefined => {
    const rel = posix(relative(root, file));
    let path: string | undefined;
    if (rel.startsWith(`${shell}/`)) path = rel.slice(shell.length + 1);
    else {
      const pkg = sorted.find(({ dir }) => rel.startsWith(`${dir}/${docsDir}/`));
      if (pkg) path = `${pkg.slug}/${rel.slice(pkg.dir.length + docsDir.length + 2)}`;
    }
    return path && `/${path.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1")}`;
  };

  // vitepress-sidebar resolves `documentRootPath` from the current working directory
  const sidebarOptions = (
    docsRoot: string,
    resolvePath: string,
    includeRootIndexFile: boolean,
  ): VitePressSidebarOptions => ({
    documentRootPath: posix(relative(process.cwd(), docsRoot)),
    resolvePath,
    // a package's index page is its landing page: list it in its own sidebar
    includeRootIndexFile,
    // handwritten pages first, the generated `api/` folder last
    sortFolderTo: includeRootIndexFile ? "bottom" : undefined,
    collapsed: true,
    useFolderLinkFromIndexFile: true,
    useTitleFromFrontmatter: true,
    // optional `order` front matter
    sortMenusByFrontmatterOrder: true,
    useTitleFromFileHeading: true,
    useFolderTitleFromIndexFile: true,
  });
  const sidebar = generateSidebar([
    sidebarOptions(join(root, shell), "/", false),
    ...sorted.map(({ slug, dir }) => sidebarOptions(join(root, dir, docsDir), `/${slug}/`, true)),
  ]) as DefaultTheme.Sidebar;

  const markdownConfig: MarkdownConfig = (md) => {
    // On-disk relative links (`../../vite/docs/lib.md`) are resolved from the real source file
    // (`env.realPath`; with rewrites `env.path` is the virtual one), then mapped to site URLs.
    md.core.ruler.push("marmotte-workspace-links", (state) => {
      const file = state.env.realPath as string | undefined;
      if (!file) return;
      for (const block of state.tokens) {
        for (const token of block.children ?? []) {
          if (token.type !== "link_open") continue;
          const match = token.attrGet("href")?.match(/^(\.{1,2}\/[^#?]*\.md)(#.*)?$/);
          const url = match && toUrl(resolve(dirname(file), match[1]));
          if (url) token.attrSet("href", url + (match[2] ?? ""));
        }
      }
    });
  };

  return {
    srcDir: posix(relative(join(root, shell), root)) || ".",
    srcExclude: [
      ...excludes(
        root,
        shell,
        // all packages, docs or not: their other files must be left out too
        allPackages.map(({ dir }) => dir),
        docsDir,
      ),
      ...(options.exclude ?? []),
    ],
    rewrites: {
      [`${shell}/:rest*`]: ":rest*",
      ...Object.fromEntries(
        sorted.map(({ slug, dir }) => [`${dir}/${docsDir}/:rest*`, `${slug}/:rest*`]),
      ),
    },
    markdown: { config: markdownConfig },
    vite: {
      plugins:
        options.restart === false
          ? []
          : [
              restartOnPageChanges(
                [join(root, shell), ...sorted.map(({ dir }) => join(root, dir, docsDir))],
                typeof options.restart === "object" ? options.restart : {},
              ),
            ],
    },
    themeConfig: {
      nav: [
        {
          text: navText,
          items: sorted.map(({ name, link }) => ({ text: name, link })),
        },
      ],
      sidebar,
    },
  } satisfies UserConfig;
}
