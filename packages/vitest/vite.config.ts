import { defineConfig } from "vite-plus";
import { packageConfig } from "../../tooling/pack";

export default defineConfig(
  packageConfig({
    test: true,
    pack: {
      entry: { index: "src/index.ts", tmpdir: "src/tmpdir.ts" },
    },
  }),
);
