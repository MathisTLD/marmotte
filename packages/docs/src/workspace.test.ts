import { describe, expect, test } from "vitest";
import { createMarkdownRenderer } from "vitepress";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { withTmpDir } from "@mrmt/vitest";
import { workspaceDocs } from "./workspace/index.js";

const tmp = withTmpDir();

async function write(file: string, content = "# page\n") {
  const path = join(tmp.path, file);
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, content);
}

/** a pnpm workspace: a (index + guide), b (no index), c (no docs), root README, site shell */
async function setup() {
  await write("pnpm-workspace.yaml", "packages:\n  - packages/*\n");
  await write("package.json", JSON.stringify({ name: "root", private: true }));
  await write("README.md");
  await write("docs/index.md");
  for (const name of ["a", "b", "c"]) {
    await write(
      `packages/${name}/package.json`,
      JSON.stringify({ name: `@x/${name}`, version: "1.0.0" }),
    );
    await write(`packages/${name}/README.md`);
    await write(`packages/${name}/src/index.ts`, "export {};\n");
  }
  await write("packages/a/docs/index.md", "---\ntitle: Alpha\n---\n# ignored heading\n");
  await write("packages/a/docs/guide.md");
  await write("packages/b/docs/only/x.md");
}

/** a mixed workspace: pnpm + uv (Python) */
async function setupMixed() {
  await setup();
  await write(
    "pyproject.toml",
    `[tool.uv.workspace]\nmembers = ["packages/python-lib"]\n\n[tool.uv]\npython = "3.12"\n`,
  );
  await write(
    "packages/python-lib/pyproject.toml",
    `[project]\nname = "mrmt-python-lib"\nversion = "0.1.0"\n`,
  );
  await write("packages/python-lib/docs/index.md", "# Python lib\n");
  await write("packages/python-lib/src/mrmt_python_lib/__init__.py", "");
}

describe("workspaceDocs", () => {
  test("discovers packages with docs, maps them to urls and leaves other files out", async () => {
    await setup();
    const config = await workspaceDocs({
      root: tmp.path,
      sections: { "packages/b": { order: -1 } },
    });

    expect(config.srcDir).toBe("..");
    expect(config.rewrites).toEqual({
      "docs/:rest*": ":rest*",
      "packages/a/docs/:rest*": "packages/a/:rest*",
      "packages/b/docs/:rest*": "packages/b/:rest*",
    });
    // `c` has no docs: not in the nav. `b` is ordered first and has no index: labelled with its
    // directory, links its first page. `a` is labelled with its index front matter title.
    expect(config.themeConfig.nav[0].items).toEqual([
      { text: "b", link: "/packages/b/only/x" },
      { text: "Alpha", link: "/packages/a/" },
    ]);
    expect(Object.keys(config.themeConfig.sidebar).sort()).toEqual([
      "/",
      "/packages/a/",
      "/packages/b/",
    ]);
    // the shell sidebar ends with the same package list as the nav
    const shellItems = (config.themeConfig.sidebar as any)["/"].items;
    expect(shellItems.at(-1)).toMatchObject({
      text: "Packages",
      items: config.themeConfig.nav[0].items,
    });
    // everything but the docs folders is excluded
    expect(config.srcExclude).toEqual(
      expect.arrayContaining([
        "**/node_modules/**",
        "README.md",
        "packages/a/README.md",
        "packages/a/src/**",
        "packages/c/README.md",
        "packages/c/src/**",
      ]),
    );
    expect(config.srcExclude.filter((glob) => glob.includes("/docs"))).toEqual([]);
  });

  test("sections override the title and order, the others keep their defaults", async () => {
    await setup();
    const config = await workspaceDocs({
      root: tmp.path,
      sections: { "packages/a": { title: "A!", order: 1 } },
    });
    // b (0) before a (1); a's title comes from the config, not its front matter
    expect(config.themeConfig.nav[0].items.map((i: { text: string }) => i.text)).toEqual([
      "b",
      "A!",
    ]);
  });

  test("relative .md links resolve to site urls, across packages and to the shell", async () => {
    await setup();
    const config = await workspaceDocs({ root: tmp.path });
    const md = await createMarkdownRenderer(tmp.path, { config: config.markdown.config });
    // with rewrites, `env.path` is the virtual path and `env.realPath` the real file
    const html = md.render(
      "[own](./guide.md) [other](../../b/docs/only/x.md#top) [shell](../../../docs/index.md)",
      {
        path: join(tmp.path, "packages/a/index.md"),
        relativePath: "packages/a/index.md",
        realPath: join(tmp.path, "packages/a/docs/index.md"),
      },
    );
    expect(html).toContain('href="/packages/a/guide.html"');
    expect(html).toContain('href="/packages/b/only/x.html#top"');
    expect(html).toContain('href="/"');
  });

  test("discovers uv workspace packages alongside npm/pnpm", async () => {
    await setupMixed();
    const config = await workspaceDocs({
      root: tmp.path,
      sections: { "packages/b": { order: -1 } },
    });

    // nav should list both npm and uv packages (title from the first heading for the uv one)
    expect(config.themeConfig.nav[0].items.map((i: { text: string }) => i.text)).toEqual([
      "b",
      "Alpha",
      "Python lib",
    ]);
    // rewrites should include the uv package
    expect(config.rewrites).toHaveProperty("packages/python-lib/docs/:rest*");
    // srcExclude should leave out the uv package's non-docs files
    expect(config.srcExclude).toEqual(expect.arrayContaining(["packages/python-lib/src/**"]));
    // sidebar should have the uv package
    expect(Object.keys(config.themeConfig.sidebar).sort()).toEqual([
      "/",
      "/packages/a/",
      "/packages/b/",
      "/packages/python-lib/",
    ]);
  });
});
