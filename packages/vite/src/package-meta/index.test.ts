import { expect, test } from "vitest";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build, createServer } from "vite";
import { withTmpDir } from "@mrmt/vitest";
import { PackageMeta } from "./index";

const tmp = withTmpDir();

/** a project whose entry prints its own package name and version */
async function setup() {
  await writeFile(
    join(tmp.path, "package.json"),
    JSON.stringify({ name: "@x/pkg", version: "1.2.3" }),
  );
  await mkdir(join(tmp.path, "src"), { recursive: true });
  await writeFile(
    join(tmp.path, "src/index.ts"),
    "export const meta = [import.meta.env.VITE_PACKAGE_NAME, import.meta.env.VITE_PACKAGE_VERSION];\n",
  );
}

test("vite build injects the package name and version", async () => {
  await setup();
  await build({
    root: tmp.path,
    configFile: false,
    logLevel: "silent",
    plugins: [PackageMeta()],
    build: { lib: { entry: "src/index.ts", formats: ["es"] }, outDir: "out", minify: false },
  });
  const out = join(tmp.path, "out");
  const code = await readFile(
    join(
      out,
      (await readdir(out)).find((f) => /\.m?js$/.test(f))!,
    ),
    "utf8",
  );
  expect(code).toContain('"@x/pkg"');
  expect(code).toContain('"1.2.3"');
});

test("the dev server injects the package name and version", async () => {
  await setup();
  const server = await createServer({
    root: tmp.path,
    configFile: false,
    logLevel: "silent",
    plugins: [PackageMeta()],
    server: { middlewareMode: true },
  });
  try {
    const mod = await server.ssrLoadModule("/src/index.ts");
    expect(mod.meta).toEqual(["@x/pkg", "1.2.3"]);
  } finally {
    await server.close();
  }
});
