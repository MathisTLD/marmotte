import { defineConfig } from "vite-plus";
import { packageConfig } from "../../tooling/pack";

export default defineConfig(
  packageConfig(import.meta.dirname, {
    test: true,
    pack: {
      entry: {
        index: "src/workspace/index.ts",
        "providers/node": "src/workspace/providers/node.ts",
        "providers/uv": "src/workspace/providers/uv.ts",
      },
    },
  }),
);
