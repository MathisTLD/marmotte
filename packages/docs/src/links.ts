// Relative `.md` links between pages, written as on-disk paths (`../../vite/docs/lib.md`), mapped
// to site URLs. VitePress can't do it itself: with `rewrites`, it resolves a relative link from the
// rewritten path, not from the real file.
import { dirname, resolve } from "node:path";
import type { UserConfig } from "vitepress";

type MarkdownConfig = NonNullable<NonNullable<UserConfig["markdown"]>["config"]>;

/**
 * markdown-it setup (`markdown.config`) that rewrites relative `.md` links.
 * @param toUrl maps the absolute path of a source file to its site URL, `undefined` if it isn't a page
 */
export function relativeLinks(toUrl: (file: string) => string | undefined): MarkdownConfig {
  return (md) => {
    // `env.realPath` is the real source file (`env.path` is the virtual, rewritten one)
    md.core.ruler.push("marmotte-relative-links", (state) => {
      const file = state.env.realPath as string | undefined;
      if (!file) return;
      for (const block of state.tokens) {
        for (const token of block.children ?? []) {
          if (token.type !== "link_open") continue;
          const match = token.attrGet("href")?.match(/^(\.{1,2}\/[^#?]*\.md)(#.*)?$/);
          const url = match && toUrl(resolve(dirname(file), match[1]));
          if (url) token.attrSet("href", url + (match[2] ?? ""));
        }
      }
    });
  };
}
