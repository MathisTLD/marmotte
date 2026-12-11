// Relative `.md` links between pages, written as on-disk paths (`../../vite/docs/lib.md`), mapped
// to site paths. VitePress can't do it itself: with `rewrites`, it resolves a relative link from the
// rewritten path, not from the real file.
import { dirname, resolve } from "node:path";
import type { Plugin } from "vite";

const LINK = /\]\((\.{1,2}\/[^)\s#?]*\.md)(#[^)\s]*)?\)/g;

/**
 * Vite plugin rewriting relative `.md` links in the markdown source, before VitePress and other
 * plugins (vitepress-plugin-llms) read it.
 * @param toUrl maps the absolute path of a source file to its site path, `undefined` if it isn't a page
 */
export function relativeLinks(toUrl: (file: string) => string | undefined): Plugin {
  return {
    name: "marmotte:relative-links",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith(".md")) return;
      // ponytail: also rewrites link syntax inside code blocks; parse the markdown if that bites
      const out = code.replace(LINK, (link, path: string, hash = "") => {
        const url = toUrl(resolve(dirname(id), path));
        return url ? `](${url}${hash})` : link;
      });
      return out === code ? undefined : { code: out, map: null };
    },
  };
}
