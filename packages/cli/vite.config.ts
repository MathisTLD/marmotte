import { defineConfig } from "vite-plus";
// from source: configs are loaded before any package is built (a fresh checkout has no dist)
import { PackageMeta } from "../vite/src/package-meta";
import { packageConfig } from "../../tooling/pack";

export default defineConfig(
  packageConfig({
    test: true,
    pack: {
      plugins: [PackageMeta()],
      entry: {
        "cli/index": "src/cli/index.ts",
        "cli/api": "src/cli/api.ts",
        "mcp/index": "src/mcp/index.ts",
      },
    },
  }),
);
