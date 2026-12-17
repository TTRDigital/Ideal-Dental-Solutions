import test from "node:test";
import assert from "node:assert/strict";
import { designPlainPages } from "../lib/site/page-design.ts";

const page = (inner: string) => `<article><div class="entry-content x">${inner}\n\t\t</div>\n\n\t</article>`;

test("profile keeps its own wording and gains photo and before and after", () => {
  const html = designPlainPages(page(`<h1>Dr. A</h1><p>One.</p><p>Two.</p><p>Three.</p>`), "/dr-mehdi-adili/");
  assert.match(html, /<p>One\.<\/p><p>Two\.<\/p><p>Three\.<\/p>/);
  assert.match(html, /img-2364234/);
  assert.ok((html.match(/ba-\d+\.png\.webp/g) || []).length >= 6);
  assert.doesNotMatch(html, /same-day|24\/7|walk-in|Arlington/i);
});

test("town pages keep their content and add photos", () => {
  const html = designPlainPages(page(`<h1>Vienna</h1><p>Own text.</p>`), "/locations/vienna/");
  assert.match(html, /Own text\./);
  assert.ok((html.match(/ba-\d+\.png\.webp/g) || []).length >= 6);
});

test("other pages are untouched", () => {
  const h = page("<p>x</p>");
  assert.equal(designPlainPages(h, "/about-us/"), h);
});
