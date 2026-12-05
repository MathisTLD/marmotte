import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Title of a docs folder's landing page: the `index.md` front matter `title`, else its first `#`
 * heading (the rule the sidebar applies to every page).
 */
export function indexTitle(docs: string): string | undefined {
  const file = join(docs, "index.md");
  if (!existsSync(file)) return;
  const source = readFileSync(file, "utf8");
  const [, front = "", body = source] =
    source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/) ?? [];
  // ponytail: single-line `title:` only, no YAML parser; add one if multi-line titles show up
  const title = front.match(/^title:\s*(.+?)\s*$/m)?.[1]?.replace(/^(["'])(.*)\1$/, "$2");
  return title || body.match(/^#\s+(.+?)\s*$/m)?.[1];
}
