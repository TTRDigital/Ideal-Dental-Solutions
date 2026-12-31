/**
 * Photo swaps seed plan (TTR-6226; the same shape as Alpha's, Capital's and Diamond's): for each page, the site photos its main content shows, in order,
 * rendered from the built-in copy (content/seed.json) the same way the site renders it (lib/site/render.ts), so TTR OS can seed each page's photoSwaps
 * document with them. Read only; it writes content/photo-swaps-plan.json.
 *   node --experimental-strip-types --no-warnings scripts/photo-swaps-plan.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { renderDocument } from "../lib/site/render.ts";
import { buildSiteData, resolvePath, type SeedDoc } from "../lib/site/local.ts";
import { photosOn } from "../lib/site/photo-swaps.ts";

const docs = JSON.parse(readFileSync("content/seed.json", "utf8")) as SeedDoc[];
const data = buildSiteData(docs);
const plan: Record<string, { from: string; file: string }[]> = {};
for (const path of docs.filter((d) => d._type === "page" && typeof d.path === "string").map((d) => String(d.path)).sort()) {
  const r = resolvePath(docs, path);
  if (!r || r.kind !== "page") continue;
  const photos = photosOn(renderDocument(r, data, path, { projectId: "x", dataset: "production" }));
  if (photos.length) plan[path] = photos.map((src) => ({ from: src, file: src }));
}
writeFileSync("content/photo-swaps-plan.json", JSON.stringify(plan, null, 1) + "\n");
console.log(`${Object.keys(plan).length} pages, ${Object.values(plan).reduce((n, l) => n + l.length, 0)} photos`);
