import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

declare global {
  interface ImportMetaEnv {
    /** `name` of the package being built, from its `package.json` */
    readonly VITE_PACKAGE_NAME: string;
    /** `version` of the package being built, from its `package.json` */
    readonly VITE_PACKAGE_VERSION: string;
  }
}

/**
 * Replaces `import.meta.env.VITE_PACKAGE_NAME` and `import.meta.env.VITE_PACKAGE_VERSION` with the
 * `name` and `version` of the `package.json` in the project root. Works in Vite builds and in
 * `vp pack`.
 */
export function PackageMeta(): Plugin {
  const defines = (root: string) => {
    const { name, version } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
    return {
      "import.meta.env.VITE_PACKAGE_NAME": JSON.stringify(name),
      "import.meta.env.VITE_PACKAGE_VERSION": JSON.stringify(version),
    };
  };
  return {
    name: "marmotte:package-meta",
    // Vite
    config: (config) => ({ define: defines(config.root ?? process.cwd()) }),
    // `vp pack` (rolldown) doesn't call `config`
    options(options) {
      options.transform = {
        ...options.transform,
        define: { ...options.transform?.define, ...defines(options.cwd ?? process.cwd()) },
      };
      return options;
    },
  };
}
