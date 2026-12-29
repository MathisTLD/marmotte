// VitePress config for monorepos where each package keeps its docs next to its code
// (`packages/<pkg>/docs/**`) and one site aggregates them. Pages are read in place (no copy),
// served under `/<package dir>/`. Discovers npm, pnpm and uv (Python) packages.
import { readdirSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import {
  generateSidebar,
  restartOnPageChanges,
  type RestartOptions,
  type VitePressSidebarOptions,
} from "@mrmt/vitepress-plugin-sidebar";
import type { DefaultTheme, UserConfig } from "vitepress";
import llmstxt from "vitepress-plugin-llms";
import { relativeLinks } from "../links.js";
import { nodeProvider, uvProvider } from "./providers/index.js";
import type { DocsPackage, WorkspaceProvider } from "./providers/index.js";
import { posix } from "./providers/index.js";
import { indexTitle } from "./title.js";

// for custom providers
export type { DocsPackage, ResolvedPackage, WorkspaceProvider } from "./providers/index.js";
export { dirProvider, firstPage, hasMarkdown, posix } from "./providers/index.js";

export interface WorkspaceDocsOptions {
  /** Monorepo root. Defaults to the workspace root found from `process.cwd()`. */
  root?: string;
  /** The site shell (home page, cross-cutting docs), relative to `root`. @default "docs" */
  shell?: string;
  /** Docs folder inside each package. @default "docs" */
  docsDir?: string;
  /**
   * Per-section overrides, keyed by the section's directory (`packages/vite`).
   * - `order`: position in the nav and the Packages list, lowest first. Sections without one
   *   count as `0` (like the sidebar) and tie alphabetically, so set only the few you care about.
   * - `title`: label in the nav. Defaults to the title of the section's `index.md` (front matter
   *   `title`, else its first `#` heading), else the directory name.
   */
  sections?: Record<string, { order?: number; title?: string }>;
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
  /**
   * LLM-friendly output from [vitepress-plugin-llms](https://github.com/okineadev/vitepress-plugin-llms):
   * `/llms.txt`, `/llms-full.txt` and a `.md` copy of every page. Its options, or `false`.
   * @default {}
   */
  llms?: false | Parameters<typeof llmstxt>[0];
  /** Providers to use. Defaults to `[nodeProvider, uvProvider]`. Pass `[]` for no providers. */
  providers?: WorkspaceProvider[];
}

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
  // folders holding packages, at any depth (`packages`, `infra/services`, and `infra` above it)
  const ancestors = new Set([""]);
  for (const dir of packageDirs)
    for (let i = dir.indexOf("/"); i !== -1; i = dir.indexOf("/", i + 1))
      ancestors.add(dir.slice(0, i));
  for (const dir of ancestors) {
    // keep the shell (at the root), the folders holding packages and the package folders
    excludeEntries(dir, (name) => {
      const path = dir ? `${dir}/${name}` : name;
      return path === shell || ancestors.has(path) || packageDirs.includes(path);
    });
  }
  // inside each package: keep the docs folder only
  for (const dir of packageDirs) excludeEntries(dir, (name) => name === docsDir);
  return [...out];
}

/**
 * VitePress config pieces for a monorepo whose packages keep their docs next to its code.
 *
 * - every workspace package (npm, pnpm and uv workspaces) with markdown
 *   in its `docs/` folder is served at `/<package dir>/` (`/packages/vite/`)
 * - the shell folder (default `docs/`) is served at `/`
 * - relative links between `.md` files work on disk **and** on the site, so people and agents can
 *   follow them without the built site (`../../vite/docs/lib.md`)
 * - a nav dropdown and one sidebar per package
 *
 * ```ts
 * // docs/.vitepress/config.ts
 * export default defineConfig({
 *   extends: await workspaceDocs(),
 *   title: "my monorepo",
 * });
 * ```
 *
 * Use it as VitePress's `extends`: your own config is merged on top (objects deeply, arrays
 * appended, so your `nav` items come after the Packages dropdown).
 */
export async function workspaceDocs(options: WorkspaceDocsOptions = {}) {
  const {
    shell = "docs",
    docsDir = "docs",
    navText = "Packages",
    sections = {},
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
  const slugs = new Map<string, string>();
  for (const { slug, dir } of uniqueDocsPackages) {
    const other = slugs.get(slug);
    if (other)
      throw new Error(`workspaceDocs: "${other}" and "${dir}" are both served at /${slug}/`);
    slugs.set(slug, dir);
  }

  const sorted = uniqueDocsPackages.sort((a, b) => {
    const rank = ({ dir }: DocsPackage) => sections[dir]?.order ?? 0;
    return rank(a) - rank(b) || a.slug.localeCompare(b.slug);
  });

  /** source file relative to `root` -> page path on the site (`packages/a/docs/x.md` -> `packages/a/x.md`) */
  const rewrite = (rel: string): string | undefined => {
    if (rel.startsWith(`${shell}/`)) return rel.slice(shell.length + 1);
    const pkg = sorted.find(({ dir }) => rel.startsWith(`${dir}/${docsDir}/`));
    if (pkg) return `${pkg.slug}/${rel.slice(pkg.dir.length + docsDir.length + 2)}`;
  };
  /** absolute path of a source file -> site path (`/packages/a/x.md`, `/packages/a/` for an index) */
  const toUrl = (file: string): string | undefined => {
    const path = rewrite(posix(relative(root, file)));
    return path && `/${path.replace(/(^|\/)index\.md$/, "$1")}`;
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
  ]) as Record<string, { items: DefaultTheme.SidebarItem[] }>;
  const packageItems = sorted.map(({ dir, link }) => ({
    text: sections[dir]?.title ?? indexTitle(join(root, dir, docsDir)) ?? basename(dir),
    link,
  }));
  // the shell sidebar lists the packages too, so they are reachable without the nav dropdown
  if (packageItems.length)
    sidebar["/"]?.items.push({ text: navText, collapsed: false, items: packageItems });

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
    // a function, not `:rest*` patterns: plugins reading `rewrites` (vitepress-plugin-llms) don't
    // all parse those patterns like VitePress does
    rewrites: (id: string) => rewrite(id) ?? id,
    vite: {
      plugins: [
        // before llmstxt, which reads the markdown source
        relativeLinks(toUrl),
        options.restart !== false &&
          restartOnPageChanges(
            [join(root, shell), ...sorted.map(({ dir }) => join(root, dir, docsDir))],
            typeof options.restart === "object" ? options.restart : {},
          ),
        options.llms !== false && llmstxt(options.llms ?? {}),
      ].filter((plugin) => plugin !== false),
    },
    themeConfig: {
      nav: packageItems.length ? [{ text: navText, items: packageItems }] : [],
      sidebar,
    },
  } satisfies UserConfig;
}
