import { defineConfig } from "vite-plus";
import { packageConfig } from "../../tooling/pack";
import { PackageMeta } from "./src/package-meta";
import { apiDocs } from "../../tooling/typedoc";

const entry = {
  lib: "src/lib.ts",
  "lib/context": "src/lib/context.ts",
  "base-config": "src/base-config.ts",
  codegen: "src/codegen.ts",
  "docs/index": "src/docs/index.ts",
  dts: "src/dts.ts",
  "package-meta/index": "src/package-meta/index.ts",
};

export default defineConfig(
  packageConfig({
    test: true,
    pack: { entry, plugins: [PackageMeta(), apiDocs(import.meta.dirname, entry)] },
  }),
);
