import { defineConfig } from "vite-plus";
import { packageConfig } from "../../tooling/pack";

export default defineConfig(
  packageConfig({
    test: true,
    pack: {
      entry: {
        fs: "src/fs.ts",
        merge: "src/merge.ts",
        "package-json": "src/package-json.ts",
        "codegen/index": "src/codegen/index.ts",
      },
    },
  }),
);
