import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyAdditionToContent,
  applyAdditionToHtml,
  applyAdditionToPost,
  closingStart,
  hasAddition,
  mapSections,
  replaceAcrossSpans,
  replaceInHtml,
  withAddition,
  type PageAdditionDoc,
} from "../lib/content-page.ts";
import { resolveBlog } from "../lib/site/blog.ts";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import type { Fields } from "../lib/render/template.ts";
import { posts } from "../content/blog/posts.ts";
import { PAGE_ADDITION_QUERY } from "../lib/content-page.ts";
import { ADDITION_QUERY } from "../lib/site/preview-query.ts";

// TTR-3983 on Ideal: page additions for the 16 pages whose H1 or opening words are built in code.
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const page = (path: string) => seed.findLast((d) => d._type === "page" && d.path === path) as unknown as PageDoc & { content: Fields[] };
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };
const render = (doc: PageDoc, path: string) => renderDocument({ kind: "page", doc, ancestors: [] }, buildSiteData(seed), path, opts);
const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const add = (a: Omit<PageAdditionDoc, "_id">): PageAdditionDoc => ({ _id: "pageAddition.test", ...a });
const TOWNS = ["/locations/", "/locations/tysons/", "/locations/vienna/", "/locations/falls-church/", "/locations/great-falls/", "/locations/potomac/"];

test("an empty or missing addition changes nothing, on every page", () => {
  assert.equal(hasAddition(null), false);
  assert.equal(hasAddition(add({ path: "/x/", h1: " ", sections: [{ heading: "" }], firstSentence: { from: "a", to: "" } })), false);
  for (const d of seed.filter((x) => x._type === "page" && Array.isArray(x.content))) {
    const r = { kind: "page" as const, doc: d as unknown as PageDoc, ancestors: [] };
    assert.equal(withAddition(r, null), r, d.path as string);
    assert.equal(withAddition(r, add({ path: d.path as string })), r, d.path as string);
  }
  for (const p of ["/blog/", ...posts.map((p) => `/blog/${p.slug}/`)]) assert.deepEqual(resolveBlog(p, [], add({ path: p })), resolveBlog(p), p);
});

test("the queries read only pageAddition documents, drafts first in a preview", () => {
  assert.match(PAGE_ADDITION_QUERY, /^\*\[_type == "pageAddition" && path == \$path\]/);
  assert.match(ADDITION_QUERY, /order\(\(_id in path\("drafts\.\*\*"\)\) desc, _updatedAt desc\)/);
});

test("first sentence: matched across bold and link spans, unchanged when not found", () => {
  const kids = [
    { _type: "span", _key: "a", text: "We place ", marks: [] },
    { _type: "span", _key: "b", text: "dental implants", marks: ["strong"] },
    { _type: "span", _key: "c", text: " in McLean.", marks: ["lnk"] },
  ];
  assert.deepEqual(replaceAcrossSpans(kids, "dental", "tooth")!.map((k) => k.text), ["We place ", "tooth implants", " in McLean."]);
  const across = replaceAcrossSpans(kids, "place dental implants in", "restore smiles in")!;
  assert.deepEqual(across.map((k) => [k.text, k.marks]), [["We ", []], ["restore smiles in", []], [" McLean.", ["lnk"]]]);
  assert.equal(replaceAcrossSpans(kids, "not here", "x"), null);

  assert.equal(replaceInHtml("<p>Hello <strong>big world</strong> today</p>", "big", "small"), "<p>Hello <strong>small world</strong> today</p>");
  assert.equal(replaceInHtml("<p>Hello <strong>big world</strong> today</p>", "Hello big", "Hi"), "<p>Hi<strong> world</strong> today</p>");
  assert.equal(replaceInHtml('<p><a href="/x">click here</a> now &amp; then</p>', "here now & then", "TO"), '<p><a href="/x">click </a>TO</p>');
  assert.equal(replaceInHtml("<p>One\n  two</p>", "One two", "1 & 2"), "<p>1 &amp; 2</p>");
  assert.equal(replaceInHtml("<p>One two</p>", "three", "x"), null);
});

test("town pages: H1, one sentence, lead sentence and sections", () => {
  for (const path of TOWNS) {
    const doc = page(path);
    const before = render(doc, path);
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(before)![1].trim();
    // The opening words: the first paragraph under the H1 that is not the breadcrumb.
    const opening = text(/<\/h1>[\s\S]*?<p\b[^>]*>([\s\S]*?)<\/p>/.exec(before.slice(before.indexOf("<h1")).replace(/<nav\b[\s\S]*?<\/nav>/g, ""))![1]).trim();
    const from = opening.split(" ").slice(2, 9).join(" ");

    const changed = { ...doc, content: applyAdditionToContent(doc.content, add({ h1: "A New Heading", firstSentence: { from, to: "NEW APPROVED WORDS" } })) };
    const after = render(changed, path);
    assert.match(after, /<h1\b[^>]*>A New Heading<\/h1>/, path);
    assert.ok(!after.includes(`>${h1}<`), `${path}: old H1 gone`);
    assert.ok(text(after).includes("NEW APPROVED WORDS"), `${path}: sentence changed`);
    assert.equal(count(text(after), from), count(text(before), from) - 1, `${path}: old words gone`);
    assert.equal(after.length - before.length, "A New Heading".length - h1.length + "NEW APPROVED WORDS".length - from.length - (before.match(/&amp;/g)!.length - after.match(/&amp;/g)!.length) * 4, `${path}: nothing else changed`);

    const stale = applyAdditionToContent(doc.content, add({ firstSentence: { from: "words that are not on this page", to: "X" } }));
    assert.equal(render({ ...doc, content: stale }, path), before, `${path}: stale from changes nothing`);

    const led = render({ ...doc, content: applyAdditionToContent(doc.content, add({ leadSentence: "Lead sentence here." })) }, path);
    assert.ok(text(led).includes(`Lead sentence here. ${opening.slice(0, 40)}`), `${path}: lead in front of the opening words`);
    assert.ok(!/<nav\b[^>]*>(?:(?!<\/nav>)[\s\S])*Lead sentence here/.test(led), `${path}: not in the breadcrumb`);

    const sec = applyAdditionToContent(doc.content, add({ sections: [{ _key: "k", heading: "When to Call Us", body: null, bullets: ["Bleeding gums", "Tooth pain"] }] }));
    const at = closingStart(doc.content);
    assert.equal(sec.length, doc.content.length + 1);
    assert.equal(sec[at]._type, "elRichText", `${path}: section before the FAQ`);
    assert.match(JSON.stringify(sec[at + 1]), /Frequently Asked|Questions About/, `${path}: the FAQ follows`);
    const html = render({ ...doc, content: sec }, path);
    assert.ok(html.indexOf("When to Call Us") > 0 && html.indexOf("When to Call Us") < html.indexOf("Questions"), `${path}: printed before the FAQ`);
    assert.match(html, /<li>Bleeding gums<\/li>/);
  }
});

test("service pages: sections go before the closing call to action or FAQ", () => {
  const doc = page("/services/restorative-dentistry/dentures/");
  const at = closingStart(doc.content);
  assert.match(JSON.stringify(doc.content[at]), /"title":"Ready to Restore Your Smile with Dentures\?/);
  const home = page("/");
  assert.match(JSON.stringify(home.content[closingStart(home.content)]), /Smile Reimagined/);
  // The appointment page: never above the H1's section.
  const appt = page("/appointment/");
  assert.ok(closingStart(appt.content) >= 1);
});

test("new opening words replace the town page's, keeping its white paragraph style", () => {
  const doc = page("/locations/tysons/");
  const intro = [{ _type: "block" as const, _key: "i", style: "normal", markDefs: [], children: [{ _type: "span" as const, _key: "is", text: "Fresh opening words.", marks: [] }] }];
  const before = render(doc, "/locations/tysons/");
  const html = render({ ...doc, content: applyAdditionToContent(doc.content, add({ intro })) }, "/locations/tysons/");
  assert.match(html, /<p style="color:#ffffff[^"]*">Fresh opening words\.<\/p>/);
  assert.equal(count(html, "has a McLean mailing address"), count(before, "has a McLean mailing address") - 1);
});

test("blog posts: H1 is the title, the opening words are the short answer, sections join the article", () => {
  for (const p of posts) {
    const path = `/blog/${p.slug}/`;
    const from = p.answer.replace(/<[^>]+>/g, "").split(" ").slice(3, 10).join(" ");
    const r = resolveBlog(path, [], add({ h1: "New Post Heading", firstSentence: { from, to: "CHANGED WORDS" }, sections: [{ heading: "Added Part", body: null, bullets: ["One", "Two"] }] }))!;
    const html = String((r.doc as PageDoc & { blogHtml: string }).blogHtml);
    assert.match(html, /<h1 class="ib-title[^>]*>New Post Heading<\/h1>/, path);
    assert.ok(text(html).includes("CHANGED WORDS") && !text(html).includes(from), `${path}: sentence`);
    assert.ok(html.includes('<h2 id="added-part" class="ib-h2">Added Part</h2>') && html.includes('href="#added-part"'), `${path}: section and its contents link`);
    assert.ok(html.indexOf("Added Part</h2>") < html.indexOf('<h2 id="faq"'), `${path}: before the questions`);
    const led = applyAdditionToPost(p, add({ leadSentence: "A lead." }));
    assert.ok(led.answer.startsWith("<p>A lead. "), path);
  }
});

test("a Sanity post: the new sections go before its closing call to action", () => {
  const post = { ...posts[0], answer: "", sections: [{ heading: "", html: "<p><em>By Ideal Dental Solutions</em></p><p>Opening.</p><h2>Part</h2><p>Words.</p><h2>Ready to book?</h2><p>Call us today.</p>" }] };
  const out = applyAdditionToPost(post, add({ leadSentence: "Lead.", sections: [{ heading: "Added", bullets: ["x"] }] }));
  assert.equal(out.sections[0].html, "<p><em>By Ideal Dental Solutions</em></p><p>Lead. Opening.</p><h2>Part</h2><p>Words.</p><h2>Added</h2><ul><li>x</li></ul><h2>Ready to book?</h2><p>Call us today.</p>");
});

test("the blog list: H1, opening words and sections before the closing band", () => {
  const html = String((resolveBlog("/blog/")!.doc as PageDoc & { blogHtml: string }).blogHtml);
  const out = applyAdditionToHtml(html, add({ h1: "Patient Guides", firstSentence: { from: "Plain answers", to: "Clear answers" }, sections: [{ heading: "More Topics", bullets: ["Crowns"] }] }));
  assert.match(out, /<h1 class="ib-title[^>]*>Patient Guides<\/h1>/);
  assert.match(out, /<p class="ib-lede[^>]*>Clear answers to the questions/);
  assert.ok(out.indexOf("More Topics") > out.indexOf('id="articles"') && out.indexOf("More Topics") < out.indexOf("ib-ask"));
});

test("mapSections: heading, text, bullets and cards; no heading, no section", () => {
  const s = mapSections([{ heading: "" }, { _key: "a", heading: "Why Us", cards: [{ title: "Experience", text: "Years of care.", href: "/about-us/" }, { title: " " }] }]);
  assert.equal(s.length, 1);
  assert.deepEqual(s[0].blocks.map((b) => (b._type === "block" ? b.style : b._type)), ["h2", "h3", "normal"]);
});
