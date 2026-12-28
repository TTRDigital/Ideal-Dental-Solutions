// The SEO fields kept in seo/overrides.json (TTR-5955): which entry a page gets, what it changes in the page's head and
// structured data, which pictures get alt text from the file, and that an empty file changes nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fillMissingAlt, overrideFor, overrideSchema, overrides, pictureKey, withSeoOverride, type SeoOverrides } from "../lib/seo-overrides.ts";

const BUSINESS = { "@context": "https://schema.org", "@type": "Dentist", name: "A" };
const GRAPH = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: "B" }] };
const file = (pages: SeoOverrides["pages"]): SeoOverrides => ({ version: 1, pages });
const ORIGIN = "https://idealdentalsolutions.com";

// A head as lib/render/seo.ts prints it, a body with a picture and a second block.
const PAGE = [
  "<!doctype html><html><head>",
  '<meta name="robots" content="index, follow" />',
  "<title>Old title | Ideal Dental Solutions</title>",
  '<meta name="description" content="Old description." />',
  `<link rel="canonical" href="${ORIGIN}/services/" />`,
  '<meta property="og:title" content="Old title" />',
  '<meta property="og:description" content="Old description." />',
  `<meta property="og:url" content="${ORIGIN}/services/" />`,
  '<meta name="twitter:title" content="Old title" />',
  `<script type="application/ld+json" class="yoast-schema-graph">${JSON.stringify(GRAPH)}</script>`,
  "</head><body>",
  '<img src="/wp-content/uploads/2024/01/office.jpg" alt="" width="10"><img src="/wp-content/uploads/2024/01/team.jpg" alt="The team">',
  '<script type="application/ld+json" id="ttr-article">{"@type":"Article"}</script>',
  "</body></html>",
].join("\n");

test("the file in the repo is one the site can read: real page addresses and valid structured data", () => {
  assert.equal(overrides.version, 1);
  for (const [path, entry] of Object.entries(overrides.pages)) {
    assert.match(path, /^\/([a-z0-9-]+\/?)*$/, path);
    if (entry.jsonLd) assert.ok(overrideSchema(entry), `${path}: structured data`);
  }
});

test("a page gets its own entry, with or without the slash, and no other page's", () => {
  const f = file({ "/": { title: "Home" }, "/services/": { title: "Services" }, "/services/dental-implants": { title: "Implants" } });
  assert.equal(overrideFor("/", f).title, "Home");
  assert.equal(overrideFor("/services", f).title, "Services");
  assert.equal(overrideFor("/services/", f).title, "Services");
  assert.equal(overrideFor("/services/dental-implants/", f).title, "Implants");
  assert.deepEqual(overrideFor("/about-us/", f), {});
});

test("structured data: one block, a list, an @graph; anything not valid, or with ratings or reviews, is left out", () => {
  for (const v of [BUSINESS, GRAPH, [BUSINESS, { "@type": "BreadcrumbList" }], [BUSINESS, GRAPH]]) assert.deepEqual(overrideSchema({ jsonLd: JSON.stringify(v) }), v);
  const bad = ["", "not json", "{}", "[]", "null", "7", '{"name":"no type"}', '[{"@type":"WebPage"},{"name":"x"}]', '{"@graph":[]}', '{"@graph":[{"name":"x"}]}'];
  bad.push(JSON.stringify({ ...BUSINESS, aggregateRating: { "@type": "AggregateRating", ratingValue: 5 } }), JSON.stringify([BUSINESS, { "@type": "Review" }]));
  for (const b of bad) assert.equal(overrideSchema({ jsonLd: b }), null, b);
});

test("no entry, or an empty file: the page is exactly as it was", () => {
  assert.equal(withSeoOverride(PAGE, "/services/", ORIGIN, file({})), PAGE);
  assert.equal(withSeoOverride(PAGE, "/services/", ORIGIN, file({ "/about-us/": { title: "T" } })), PAGE);
  assert.equal(withSeoOverride(PAGE, "/services/", ORIGIN, file({ "/services/": { jsonLd: "not json" } })), PAGE);
  assert.equal(withSeoOverride(PAGE, "/services/", ORIGIN), PAGE, "the file in the repo");
  assert.equal(fillMissingAlt(PAGE, file({})), PAGE);
});

test("title, description and canonical are printed exactly, with their Open Graph and Twitter copies", () => {
  const f = file({ "/services": { title: "Dental Services in McLean & Vienna", description: 'Care for "every" smile.', canonical: "/services/general/" } });
  const out = withSeoOverride(PAGE, "/services/", ORIGIN, f);
  assert.match(out, /<title>Dental Services in McLean &amp; Vienna<\/title>/);
  assert.match(out, /<meta name="description" content="Care for &quot;every&quot; smile." \/>/);
  assert.match(out, /<link rel="canonical" href="https:\/\/idealdentalsolutions.com\/services\/general\/" \/>/);
  assert.match(out, /<meta property="og:title" content="Dental Services in McLean &amp; Vienna" \/>/);
  assert.match(out, /<meta property="og:description" content="Care for &quot;every&quot; smile." \/>/);
  assert.match(out, /<meta property="og:url" content="https:\/\/idealdentalsolutions.com\/services\/general\/" \/>/);
  assert.match(out, /<meta name="twitter:title" content="Dental Services in McLean &amp; Vienna" \/>/);
  assert.equal(out.match(/<title>/g)?.length, 1);
  assert.equal(out.match(/name="description"/g)?.length, 1);
  assert.ok(!out.includes("Old"), "nothing of the old fields is left");
  assert.equal(out.slice(out.indexOf("</head>")), PAGE.slice(PAGE.indexOf("</head>")), "the body is untouched");
});

test("a missing description and Open Graph tags are added; an absolute canonical is kept as written", () => {
  const bare = "<html><head>\n<title>Old</title>\n</head><body></body></html>";
  const out = withSeoOverride(bare, "/", ORIGIN, file({ "/": { title: "New", description: "D", canonical: "https://example.test/x/" } }));
  assert.match(out, /<title>New<\/title>\n<meta name="description" content="D" \/>/);
  assert.match(out, /<meta property="og:title" content="New" \/>/);
  assert.match(out, /<meta property="og:description" content="D" \/>/);
  assert.match(out, /<link rel="canonical" href="https:\/\/example.test\/x\/" \/>/);
});

test("the entry's structured data is the page's only structured data", () => {
  const out = withSeoOverride(PAGE, "/services/", ORIGIN, file({ "/services/": { jsonLd: JSON.stringify([BUSINESS, GRAPH]) } }));
  const blocks = [...out.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks, [[BUSINESS, GRAPH]]);
  assert.ok(out.indexOf("application/ld+json") < out.indexOf("</head>"));
  assert.match(out, /<title>Old title/, "only the structured data changes");
});

test("one photo has one key under each of its addresses", () => {
  const p = "/wp-content/uploads/2024/01/office.jpg";
  for (const v of [`${ORIGIN}${p}`, `${p}.webp`, `${p}-768w.webp`, `${p}?v=2`, `//idealdentalsolutions.com${p}`]) assert.equal(pictureKey(v), p, v);
  assert.notEqual(pictureKey(p), pictureKey("/wp-content/uploads/2024/01/office-2.jpg"));
});

test("alt text goes only to a picture that has none", () => {
  const f = file({ "/": { alt: { [`${ORIGIN}/wp-content/uploads/2024/01/office.jpg`]: "The McLean office", "/wp-content/uploads/2024/01/team.jpg": "Not this" } } });
  const out = fillMissingAlt(PAGE, f);
  assert.match(out, /<img src="\/wp-content\/uploads\/2024\/01\/office.jpg" alt="The McLean office" width="10">/);
  assert.match(out, /alt="The team"/);
  assert.ok(!out.includes("Not this"));
  assert.equal(fillMissingAlt('<img src="/a.jpg">', file({ "/": { alt: { "/a.jpg": "A & B" } } })), '<img alt="A &amp; B" src="/a.jpg">');
});

test("the page route reads the file: alt text before the site's own pass, the head and structured data after it", () => {
  const route = readFileSync(new URL("../app/[[...path]]/route.ts", import.meta.url), "utf8");
  assert.match(route, /withSeoOverride\(seoPass\(fillMissingAlt\(page\)\), path, origin\)/);
});
