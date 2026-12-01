/**
 * Writes lib/generated/section-tones.json: for every top-level Elementor section of the site's pages, whether its
 * background is dark (dark colour or a photo) or light, read from the page's Elementor stylesheet
 * (public/wp-content/uploads/elementor/css/post-<id>.css). A section TTR OS adds to an existing page takes the
 * other tone than the section above it, as the site's own pages alternate (lib/site/ttr-design.ts).
 *
 * Run after layout changes: npm run section-tones
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Node = { _type?: string; elId?: string; tpl?: string };
type Doc = { _type?: string; wpId?: number | string; content?: Node[] };

const root = process.cwd();
const seed = JSON.parse(readFileSync(join(root, "content/seed.json"), "utf8")) as Doc[];

function luminance(color: string) {
  let r = 255,
    g = 255,
    b = 255;
  const hex = /^#([0-9a-f]{3,8})$/i.exec(color.trim());
  const rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color);
  if (hex) {
    const h = hex[1].length <= 4 ? hex[1].replace(/./g, "$&$&") : hex[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else if (rgb) [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number);
  else return 1;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const tones: Record<string, "dark" | "light"> = {};
for (const doc of seed) {
  if (doc._type !== "page" || !doc.wpId || !Array.isArray(doc.content)) continue;
  const file = join(root, `public/wp-content/uploads/elementor/css/post-${doc.wpId}.css`);
  const css = existsSync(file) ? readFileSync(file, "utf8") : "";
  for (const node of doc.content) {
    const id = node.elId || /elementor-element-([0-9a-f]+)/.exec(node.tpl || "")?.[1];
    if (!id || node._type !== "elContainer") continue;
    // The first background rule of the section (desktop), as Elementor prints it.
    const rule = new RegExp(`\\.elementor-element-${id}(?::not\\([^)]*\\))?[^{]*\\{([^}]*background-(?:color|image)[^}]*)\\}`).exec(css)?.[1] || "";
    const image = /background-image:\s*url\(/.test(rule);
    const color = /background-color:\s*([^;]+)/.exec(rule)?.[1];
    tones[id] = image || (color && luminance(color) < 0.4) ? "dark" : "light";
  }
}
writeFileSync(join(root, "lib/generated/section-tones.json"), `${JSON.stringify(tones)}\n`);
console.log(`section tones: ${Object.keys(tones).length} sections`);
