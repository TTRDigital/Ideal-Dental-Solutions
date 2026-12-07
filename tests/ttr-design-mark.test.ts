import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";
import { seoPass } from "../lib/site/seo-pass.ts";
import { TTR_DESIGN, withDesignMark } from "../lib/site/ttr-design.ts";
import { ttrDrafts } from "./fixtures/ttr-os.ts";

// TTR-3659: only new pages laid out by the TTR OS template carry data-ttr-design="ideal-v1" on <body>.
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

test("the value is ideal-v1", () => assert.equal(TTR_DESIGN, "ideal-v1"));

test("new TTR OS pages carry the mark on <body>, once", () => {
  for (const p of NEW_PAGES) {
    const html = render(p);
    assert.match(bodyTag(html), /<body data-ttr-design="ideal-v1"/, p);
    assert.equal(html.split("data-ttr-design=").length, 2, p);
  }
});

test("no other page carries it: every existing page, and existing pages with added TTR OS sections", () => {
  for (const d of drafts) {
    if (d._type !== "page" || NEW_PAGES.includes(String(d.path))) continue;
    assert.doesNotMatch(render(String(d.path)), /data-ttr-design/, String(d.path));
  }
});

test("withDesignMark never adds a second one", () => {
  const once = withDesignMark('<html><body class="x"></body></html>');
  assert.equal(once, '<html><body data-ttr-design="ideal-v1" class="x"></body></html>');
  assert.equal(withDesignMark(once), once);
});
