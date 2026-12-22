// TTR-5113: a card's background photo (elCta.bgImage, a CSS background) can be replaced from the TTR OS edit bar. The drafts preview marks each
// card's background with data-ttr-photo (its place in the page document, ending in bgUpload); public pages never get the mark. A bgUpload set in
// Sanity is shown instead of the original file; with none set the page is exactly as before.
import test from "node:test";
import assert from "node:assert/strict";
import { renderTpl, type RenderContext, type Fields } from "../lib/render/template.ts";

const card = (key: string, extra: Fields = {}): Fields => ({
  _type: "elCta", _key: key, bgImage: `/wp-content/uploads/2026/07/${key}.jpg`, bgLabel: `Photo ${key}`, title: `Card ${key}`,
  tpl: '<div class="cta"><div class="elementor-cta__bg elementor-bg" style="background-image: url([[@attr:bgImage]]);" role="img" aria-label="[[@attr:bgLabel]]"></div><h3>[[@text:title]]</h3></div>',
  ...extra,
});
const page = (cards: Fields[]): Fields => ({
  _type: "page", title: "Home",
  content: [{ _type: "elContainer", _key: "c1", tpl: '<section>[[@nodes:children]]</section>', children: [{ _type: "elContainer", _key: "grid", tpl: "<div>[[@nodes:children]]</div>", children: cards }] }],
});
const FRAME = "<main>[[@nodes:content]]</main>";
const ctx = (marks = false): RenderContext => ({ path: "/", values: {}, image: { projectId: "ncba5cqx", dataset: "production" }, ...(marks ? { ttrMarks: true, ttrPath: "" } : {}) });
const marks = (html: string) => [...html.matchAll(/data-ttr-photo="([^"]+)"/g)].map((m) => m[1].replace(/&quot;/g, '"'));

test("the drafts preview marks each card background with its place, ending in bgUpload", () => {
  const html = renderTpl(FRAME, page([card("a1"), card("b2")]), ctx(true));
  assert.deepEqual(marks(html), [
    'content[_key=="c1"].children[_key=="grid"].children[_key=="a1"].bgUpload',
    'content[_key=="c1"].children[_key=="grid"].children[_key=="b2"].bgUpload',
  ]);
  assert.match(html, /<div class="elementor-cta__bg elementor-bg" data-ttr-photo="[^"]+" style="background-image: url\(\/wp-content\/uploads\/2026\/07\/a1\.jpg\);"/);
});

test("a public page is exactly as before: no marks, the same HTML", () => {
  const plain = renderTpl(FRAME, page([card("a1"), card("b2")]), ctx(false));
  assert.equal(marks(plain).length, 0);
  assert.equal(plain.replace(/ data-ttr-photo="[^"]+"/g, ""), renderTpl(FRAME, page([card("a1"), card("b2")]), ctx(true)).replace(/ data-ttr-photo="[^"]+"/g, ""));
});

test("a node with no safe key, and everything under it, gets no mark", () => {
  const html = renderTpl(FRAME, page([card("bad key\""), card("ok")]), ctx(true));
  assert.deepEqual(marks(html), ['content[_key=="c1"].children[_key=="grid"].children[_key=="ok"].bgUpload']);
});

test("a replaced background (bgUpload) is shown from Sanity, on the preview and on the public page alike", () => {
  const ref = `image-${"d".repeat(40)}-2000x1500-jpg`;
  for (const m of [false, true]) {
    const html = renderTpl(FRAME, page([card("a1", { bgUpload: { _type: "image", asset: { _type: "reference", _ref: ref } } })]), ctx(m));
    assert.match(html, /background-image: url\(https:\/\/cdn\.sanity\.io\/images\/ncba5cqx\/production\/d{40}-2000x1500\.jpg\?w=1600&amp;auto=format\)/);
    assert.ok(!html.includes("/wp-content/uploads/2026/07/a1.jpg"));
  }
});
