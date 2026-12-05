import { defineConfig } from "vite-plus";
import { PackageMeta } from "@mrmt/vite/package-meta";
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
