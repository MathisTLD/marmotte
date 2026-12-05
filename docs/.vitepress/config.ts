import { defineConfig } from "vitepress";
import { workspaceDocs } from "@mrmt/docs";
import pkg from "../../packages/cli/package.json";

export default defineConfig({
  extends: await workspaceDocs({ order: ["vite", "vite-ui", "vitest", "cli"] }),
  title: "marmotte",
  themeConfig: {
    // enable search by default
    search: { provider: "local" },
    // added after the Packages dropdown
    nav: [{ text: `v${pkg.version}`, link: "https://www.npmjs.com/package/marmotte" }],
    socialLinks: [{ icon: "github", link: "https://github.com/MathisTLD/marmotte" }],
    editLink: {
      // pages come from `docs/` and from every `packages/<pkg>/docs/`
      pattern: ({ filePath }) =>
        `https://github.com/MathisTLD/marmotte/edit/main/${filePath.startsWith("docs/") || filePath.startsWith("packages/") ? filePath : `docs/${filePath}`}`,
    },
  },
});
