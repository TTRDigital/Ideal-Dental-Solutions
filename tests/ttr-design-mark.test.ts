import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { DESIGN, optimizeHtml } from "../lib/site/optimize.ts";
import { seoPass } from "../lib/site/seo-pass.ts";
import { TTR_DESIGN, withDesignMark } from "../lib/site/ttr-design.ts";
import { ttrDrafts } from "./fixtures/ttr-os.ts";

// TTR-3659: only new pages laid out by the TTR OS template carry data-ttr-design="ideal-v2" on <body>.
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };
const drafts = ttrDrafts(seed);
const data = buildSiteData(drafts);
const render = (path: string) => {
  const doc = drafts.find((d) => d._type === "page" && d.path === path) as unknown as PageDoc;
  return seoPass(optimizeHtml(renderDocument({ kind: "page", doc, ancestors: [] }, data, path, opts)));
};
const bodyTag = (html: string) => /<body\b[^>]*>/.exec(html)?.[0] || "";
const NEW_PAGES = ["/cosmetic-dentistry-cost/", "/same-day-dentures/", "/dental-implants-tysons/"];

test("the value is ideal-v2, the content page template's version (TTR-3659 Dec 7)", () => {
  assert.equal(TTR_DESIGN, "ideal-v2");
  // The live guard still marks page-929 (/dental-fillings-in-mclean-va/), built on the old body container, with v1.
  assert.equal(DESIGN, "ideal-v1");
});

test("new TTR OS pages carry the mark on <body>, once", () => {
  for (const p of NEW_PAGES) {
    const html = render(p);
    assert.match(bodyTag(html), /<body data-ttr-design="ideal-v2"/, p);
    assert.equal(html.split("data-ttr-design=").length, 2, p);
  }
});

// Pages built on the TTR OS body container (page-929, /dental-fillings-in-mclean-va/) are TTR OS pages too: the live
// branch's guard in optimize.ts marks them.
const hasTtrContainer = (d: SeedDoc) => JSON.stringify(d.content ?? "").includes("aa20001");

test("no other page carries it: every existing page, and existing pages with added TTR OS sections", () => {
  const skipped = drafts.filter((d) => d._type === "page" && !NEW_PAGES.includes(String(d.path)) && hasTtrContainer(d)).map((d) => d.path);
  assert.deepEqual(skipped, ["/dental-fillings-in-mclean-va/"]);
  for (const d of drafts) {
    if (d._type !== "page" || NEW_PAGES.includes(String(d.path)) || hasTtrContainer(d)) continue;
    assert.doesNotMatch(render(String(d.path)), /data-ttr-design/, String(d.path));
  }
});

test("withDesignMark never adds a second one", () => {
  const once = withDesignMark('<html><body class="x"></body></html>');
  assert.equal(once, '<html><body data-ttr-design="ideal-v2" class="x"></body></html>');
  assert.equal(withDesignMark(once), once);
});
