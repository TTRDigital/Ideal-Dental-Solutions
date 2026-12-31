// TTR-6226: Ideal's photo and word swaps work on the page's HTML, inside <main> only (pure).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applySwaps, applyPhotoSwaps, applyTextSwaps, photosOn, swapsFromCms, sanityImage, plainText, NO_SWAPS } from "../lib/site/photo-swaps.ts";
import { renderDocument } from "../lib/site/render.ts";
import { buildSiteData, resolvePath, type SeedDoc } from "../lib/site/local.ts";

const PAGE = `<html><head><meta property="og:image" content="/wp-content/uploads/a.jpg"></head><body><header><img src="/wp-content/uploads/a.jpg" alt="logo"></header>
<main id="main"><img decoding="async" width="800" height="600" src="/wp-content/uploads/a.jpg" srcset="/wp-content/uploads/a-300x200.jpg 300w" sizes="(max-width: 800px) 100vw" alt="Office">
<h2>Our office is a calm place</h2><p>Our office is a calm place to get care.</p><p class="x">Call us <a href="tel:1">today</a></p></main>
<footer><p>Our office is a calm place to get care.</p></footer></body></html>`;
const REF = "image-abc123-1200x800-jpg";
const swaps = swapsFromCms({ swaps: [{ _key: "k1", from: "/wp-content/uploads/a.jpg", ref: REF, alt: "New lobby" }, { _key: "bad", from: "/x.jpg", ref: "nope" }],
  textSwaps: [{ _key: "t1", from: "Our office is a calm place to get care.", text: "Our new office opened in May." }, { _key: "t2", from: "Hi", text: "too short" }] }, { projectId: "p1", dataset: "production" });

test("swapsFromCms reads the document and leaves out what it can't use", () => {
  assert.deepEqual(swaps.photos.map((p) => [p.key, p.image.src, p.image.width, p.image.alt]), [["k1", "https://cdn.sanity.io/images/p1/production/abc123-1200x800.jpg", 1200, "New lobby"]]);
  assert.deepEqual(swaps.words.map((w) => w.key), ["t1"], "a run under 3 words is never swapped");
  assert.deepEqual(swapsFromCms(null, { projectId: "p", dataset: "d" }), NO_SWAPS);
  assert.equal(sanityImage("image-x-1x1-png", "p", "d"), null);
});

test("a photo swap changes the <img> inside <main> only, drops its srcset and carries data-ttr-field", () => {
  const out = applyPhotoSwaps(PAGE, swaps.photos);
  assert.match(out, /<header><img src="\/wp-content\/uploads\/a\.jpg" alt="logo"><\/header>/, "the header keeps its photo");
  assert.match(out, /og:image" content="\/wp-content\/uploads\/a\.jpg"/, "the SEO tags keep theirs");
  const tag = /<main id="main">(<img[^>]*>)/.exec(out)![1];
  assert.match(tag, /^<img data-ttr-field="swaps\[_key==&quot;k1&quot;\]\.image"/);
  assert.match(tag, /src="https:\/\/cdn\.sanity\.io\/images\/p1\/production\/abc123-1200x800\.jpg"/);
  assert.match(tag, /width="1200" height="800"/);
  assert.match(tag, /alt="New lobby"/);
  assert.doesNotMatch(tag, /srcset|sizes/);
});

test("a word swap changes a whole <p> inside <main> only, never a heading or the footer", () => {
  const out = applyTextSwaps(PAGE, swaps.words);
  assert.match(out, /<main[\s\S]*<p>Our new office opened in May\.<\/p>[\s\S]*<\/main>/);
  assert.match(out, /<h2>Our office is a calm place<\/h2>/);
  assert.match(out, /<footer><p>Our office is a calm place to get care\.<\/p><\/footer>/);
  assert.equal(plainText("Call&nbsp;us <a>today</a> &amp; now"), "Call us today & now");
});

test("no swaps: the page is exactly as it was", () => {
  assert.equal(applySwaps(PAGE, NO_SWAPS), PAGE);
  assert.equal(applySwaps(PAGE, { photos: [{ key: "z", from: "/wp-content/uploads/none.jpg", image: { src: "https://x/y.jpg", width: 1, height: 1, alt: "" } }], words: [] }), PAGE, "a swap whose photo isn't on the page changes nothing");
});

test("photosOn lists the page's own photos inside <main>, and every built-in page renders the same with no swaps", () => {
  assert.deepEqual(photosOn(PAGE), ["/wp-content/uploads/a.jpg"]);
  const docs = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
  const data = buildSiteData(docs);
  let n = 0;
  for (const d of docs.filter((x) => x._type === "page").slice(0, 60)) {
    const r = resolvePath(docs, String(d.path)); if (!r || r.kind !== "page") continue;
    const html = renderDocument(r, data, String(d.path), { projectId: "p", dataset: "production" });
    assert.equal(applySwaps(html, NO_SWAPS), html); n++;
  }
  assert.ok(n > 10);
  const plan = JSON.parse(readFileSync(new URL("../content/photo-swaps-plan.json", import.meta.url), "utf8")) as Record<string, { from: string }[]>;
  assert.ok(plan["/"]?.length, "the home page is in the seed plan");
});
