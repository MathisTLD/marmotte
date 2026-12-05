import { defineConfig } from "vite-plus";
import { packageConfig } from "../../tooling/pack";

export default defineConfig(
  packageConfig({
    test: false,
    pack: { entry: { typedoc: "src/typedoc.ts" } },
  }),
);
