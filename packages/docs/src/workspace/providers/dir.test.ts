import { describe, expect, test } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { withTmpDir } from "@mrmt/vitest";
import { dirProvider, workspaceDocs } from "../index.js";

const tmp = withTmpDir();

async function write(file: string, content = "# page\n") {
  const path = join(tmp.path, file);
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, content);
}

/** a repo (no node workspace) whose units live in `<base>/` */
async function repo(name: string, base: string) {
  const root = join(tmp.path, name);
  await write(`${name}/docs/index.md`);
  await write(`${name}/README.md`);
  // a service with docs, whose nested checkout must stay hidden
  await write(`${name}/${base}/api/config.yml`, "port: 3000\n");
  await write(`${name}/${base}/api/docs/index.md`, "# API\n");
  await write(`${name}/${base}/api/upstream/docs/index.md`);
  // a service without docs
  await write(`${name}/${base}/worker/config.yml`, "port: 3000\n");
  await write(`${name}/${base}/.hidden/docs/index.md`);
  return root;
}

describe("dirProvider", () => {
  test("every subdirectory is a unit, those with docs are served at their path", async () => {
    const root = await repo("single", "services");
    const provider = dirProvider("services");

    expect((await provider.discoverAll(root)).map(({ dir }) => dir).sort()).toEqual([
      "services/api",
      "services/worker",
    ]);
    expect(await provider.findDocs(root)).toEqual([
      {
        slug: "services/api",
        name: "api",
        dir: "services/api",
        link: "/services/api/",
      },
    ]);

    const config = await workspaceDocs({ root, providers: [provider] });
    expect(config.rewrites("services/api/docs/index.md")).toBe("services/api/index.md");
    expect(config.srcExclude).toEqual(
      expect.arrayContaining([
        "README.md",
        "services/api/config.yml",
        "services/api/upstream/**",
        "services/worker/config.yml",
      ]),
    );
    expect(config.themeConfig.nav[0]?.items).toEqual([{ text: "API", link: "/services/api/" }]);
  });

  test("multi-level and absolute folders inside the root", async () => {
    const root = await repo("nested", "infra/services");
    const expected = ["infra/services/api"];
    for (const dir of ["infra/services", join(root, "infra/services")]) {
      expect((await dirProvider(dir).findDocs(root)).map(({ slug }) => slug)).toEqual(expected);
    }
    const config = await workspaceDocs({ root, providers: [dirProvider("infra/services")] });
    // `infra` holds the units: kept, and only its unrelated entries are left out
    expect(config.srcExclude).not.toContain("infra/**");
    expect(config.srcExclude).toContain("infra/services/api/config.yml");
  });

  test("a missing folder has no units; a folder outside the root throws", async () => {
    const root = await repo("bounds", "services");
    expect(await dirProvider("missing").discoverAll(root)).toEqual([]);
    for (const dir of ["..", "../elsewhere", tmp.path, "."]) {
      await expect(dirProvider(dir).discoverAll(root)).rejects.toThrow(/inside the root/);
    }
  });

  test("the same dir from two providers is deduped, two dirs on one slug throw", async () => {
    const root = await repo("collide", "services");
    const config = await workspaceDocs({
      root,
      providers: [dirProvider("services"), dirProvider("services")],
    });
    expect(config.themeConfig.nav[0]?.items).toHaveLength(1);

    const clash = { ...dirProvider("services") };
    clash.findDocs = async () => [{ slug: "services/api", name: "x", dir: "other/x", link: "/x/" }];
    await expect(
      workspaceDocs({ root, providers: [dirProvider("services"), clash] }),
    ).rejects.toThrow(/both served at \/services\/api\//);
  });
});
