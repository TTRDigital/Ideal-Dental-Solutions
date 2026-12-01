import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blocks, designTtrContent, isTtrBody } from "../lib/site/ttr-design.ts";
import { PHOTOS } from "../lib/site/ttr-photos.ts";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { markupTokens, optimizeHtml } from "../lib/site/optimize.ts";
import { faqs, seoPass } from "../lib/site/seo-pass.ts";
import type { Fields, RenderContext } from "../lib/render/template.ts";
import { fixerSection, newPage, ptBlock, ttrDrafts } from "./fixtures/ttr-os.ts";

const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const pages = seed.filter((d) => d._type === "page") as unknown as PageDoc[];
const ctx: RenderContext = { path: "/", values: {}, image: { projectId: "p", dataset: "d" } };
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };

function renderAt(docs: SeedDoc[], path: string) {
  const doc = docs.find((d) => d._type === "page" && d.path === path) as unknown as PageDoc;
  return seoPass(optimizeHtml(renderDocument({ kind: "page", doc, ancestors: [] }, buildSiteData(docs), path, opts)));
}
const count = (html: string, re: RegExp) => (html.match(re) || []).length;
const between = (html: string, a: string, b: string) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
/** The page body (the head's FAQ structured data repeats the questions). */
const main = (html: string) => html.slice(html.indexOf('<main id="main"'), html.lastIndexOf("</main>"));
const CTA = '<section class="ttr-sec ttr-dark ttr-cta">';
const drafts = ttrDrafts(seed);

test("every page the site already has keeps its exact content", () => {
  for (const p of pages) {
    assert.equal(isTtrBody(p.content), false, String(p.path));
    assert.equal(designTtrContent(p.content as Fields[], ctx, { title: String(p.title), path: p.path }), p.content, String(p.path));
  }
});

test("blocks: wrapper divs are opened, text is kept in order, broken markup is refused", () => {
  const b = blocks('<div class="w"><h2 class="x">A</h2><p>One</p></div><ul><li>x</li></ul>loose');
  assert.deepEqual(b?.map((x) => x.tag), ["h2", "p", "ul", "p"]);
  assert.equal(blocks("<p>open <b>bold</p>"), null);
});

test("a section the page fixer adds to an existing page: the page's boxed two-column block with its photo, then the band", () => {
  const html = renderAt(drafts, "/services/cosmetic-dentistry/dental-bonding/");
  const added = html.slice(html.indexOf('<style id="ttr-design">'));
  // Not a bare full-width dump: a band, the boxed column, the heading, the text beside a photo.
  assert.match(added, /<section class="ttr-sec ttr-(dark|light) ttr-split-sec"><div class="ttr-in"><div class="ttr-split[^"]*"><div class="ttr-words"><h2 class="ttr-h">How much does dental bonding cost at Ideal Dental Solutions\?<\/h2><div class="ttr-text"><p>/);
  // The bonding photo on the bonding page.
  assert.match(between(added, "ttr-split-sec", "</section>"), /dental-bonding-image\.webp/);
  // Above it is the FAQ section (cream), so it is a dark band, as the service pages alternate.
  assert.match(added, /ttr-sec ttr-dark ttr-split-sec/);
  // Then the call to action band, with the button and the tap-to-call.
  assert.match(added, /ttr-cta[\s\S]*href="\/appointment\/">Schedule Appointment<\/a><a class="ttr-btn" href="tel:\+17034420442">\(703\) 442-0442</);
  // The page's own sections are untouched and before it.
  const plain = renderAt(seed, "/services/cosmetic-dentistry/dental-bonding/");
  const from = html.indexOf('<main id="main"');
  const len = html.indexOf('<style id="ttr-design">') - from;
  assert.equal(html.slice(from, from + len), plain.slice(plain.indexOf('<main id="main"'), plain.indexOf('<main id="main"') + len));
});

test("lists become check lists and an added FAQ becomes the accordion with FAQ data", () => {
  const inv = renderAt(drafts, "/services/cosmetic-dentistry/invisalign/");
  assert.match(between(inv, "<section class=\"ttr-sec", CTA), /<div class="ttr-text">[\s\S]*<ul><li>/);
  assert.match(inv, /\.ttr-text ul>li::before\{/);
  assert.match(between(inv, "ttr-split-sec", "</section>"), /img-238461\.webp/); // the aligner photo
  const gum = renderAt(drafts, "/services/periodontic-dentistry/gum-disease-treatment/");
  const faqSec = between(gum, "ttr-sec ttr-light ttr-faq", "</section>");
  assert.ok(count(faqSec, /<details class="ttr-q"/g) >= 2);
  assert.match(faqSec, /<h2 class="ttr-h">Frequently asked questions about gum disease treatment<\/h2>/);
  assert.ok(faqs(gum).some((f) => f.q === "Is gum disease treatment painful?"));
});

test("a new TTR OS page: hero, sections with photos, icon cards, FAQ, then the band; one H1; words once", () => {
  const html = renderAt(drafts, "/same-day-dentures/");
  assert.equal(count(html, /<h1[\s>]/g), 1);
  const order = [...html.matchAll(/<section class="ttr-sec ttr-(?:dark|light) ([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(order.includes("ttr-split-sec") && order.includes("ttr-cards-sec"), order.join());
  assert.deepEqual(order.slice(-2), ["ttr-faq", "ttr-cta"]);
  // No two dark bands in a row.
  const tones = [...html.matchAll(/<section class="ttr-sec ttr-(dark|light) /g)].map((m) => m[1]);
  for (let i = 1; i < tones.length - 1; i++) assert.ok(!(tones[i] === "dark" && tones[i - 1] === "dark"), tones.join());
  // Real photos from the library, never twice; the site's icons.
  const photos = [...html.matchAll(/class="ttr-(?:photo|cta-bg)"[^>]*src="([^"]+)"/g)].map((m) => m[1].replace(/\.webp$/, "").replace(/(\.(?:png|jpe?g))\.webp$/, "$1"));
  assert.ok(photos.length >= 3);
  assert.equal(new Set(photos).size, photos.length);
  for (const p of photos) assert.ok(PHOTOS.some((x) => p.startsWith(x.src.replace(/\.webp$/, ""))), p);
  assert.match(html, /class="ttr-icon" src="\/wp-content\/uploads\/2026\/05\/icon-/);
  // The closing "Ready to ..." section is the band, with its own words.
  assert.match(between(html, CTA, "</section>"), /Ready to Restore Your Smile with Dentures\?/);
  assert.equal(count(main(html), /Ready to Restore Your Smile with Dentures\?/g), 1);
  assert.ok(faqs(html).length >= 2);
});

test("the H2 titles and paragraphs of a new page are all printed, once, in order", () => {
  const items = [
    { text: [ptBlock("Opening answer.")] },
    { h: "What is a dental implant?", level: "h2" },
    { text: [ptBlock("Part one."), ptBlock("One", "normal", "bullet"), ptBlock("Two", "normal", "bullet"), ptBlock("Three", "normal", "bullet")] },
    { h: "How the process works", level: "h2" },
    { h: "Consultation", level: "h3" },
    { text: [ptBlock("Step one.")] },
    { h: "Placement", level: "h3" },
    { text: [ptBlock("Step two.")] },
    { h: "Frequently asked questions", level: "h2" },
    { h: "Does it hurt?", level: "h3" },
    { text: [ptBlock("Answer one.")] },
    { h: "How long does it last?", level: "h3" },
    { text: [ptBlock("Answer two.")] },
    { h: "Schedule your visit", level: "h2" },
    { text: [ptBlock("Call or book online.")] },
  ];
  const docs = [...seed, newPage(seed, "t", "/dental-implants-tysons/", "Dental Implants in Tysons, VA", items)];
  const full = renderAt(docs, "/dental-implants-tysons/");
  const html = main(full);
  const order = ["Opening answer.", "What is a dental implant?", "Part one.", "How the process works", "Step one.", "Step two.", "Does it hurt?", "Answer one.", "Answer two.", "Schedule your visit", "Call or book online."];
  let at = 0;
  for (const w of order) {
    assert.equal(html.split(w).length, 2, w);
    assert.ok(html.indexOf(w) > at, w);
    at = html.indexOf(w);
  }
  assert.match(html, /ttr-sec ttr-light ttr-intro[\s\S]*Opening answer\./);
  assert.match(html, /ttr-cards-sec[\s\S]*class="ttr-card-h">Consultation</);
  assert.match(html, /ttr-cta[\s\S]*Schedule your visit[\s\S]*Call or book online\.[\s\S]*Schedule Appointment/);
  assert.doesNotMatch(html, /The Art of Exceptional Smiles/);
});

test("a page fixer section in the middle of a page stays where it was put", () => {
  const page = seed.find((d) => d.path === "/services/cosmetic-dentistry/invisalign/")!;
  const content = page.content as Fields[];
  const mid = { ...page, content: [...content.slice(0, 2), fixerSection([ptBlock("A heading", "h2"), ptBlock("Some words.")]), ...content.slice(2)] };
  const docs = seed.map((d) => (d === page ? mid : d));
  const html = renderAt(docs, String(page.path));
  const second = (content[2].elId as string) || "";
  assert.ok(html.indexOf("Some words.") < html.indexOf(`elementor-element-${second}`));
  assert.equal(count(html, /ttr-sec ttr-dark ttr-cta/g), 1);
});

test("inline colours from the hero are dropped; the page keeps its one small stylesheet", () => {
  const items = [{ text: [{ _type: "htmlBlock", _key: "h", html: '<p style="color:#ffffff;">White words.</p>' }] }, { h: "A", level: "h2" }, { text: [ptBlock("B")] }];
  const docs = [...seed, newPage(seed, "c", "/x-test/", "Test page", items)];
  const html = renderAt(docs, "/x-test/");
  assert.match(html, /<p>White words\.<\/p>/);
  assert.equal(count(html, /<link rel="stylesheet"[^>]*href="\/[^"]*"/g), 1);
  assert.ok(markupTokens(html).has("ttr-cta"));
});

test("the WebP pass leaves a phone copy URL alone", () => {
  const html = optimizeHtml(
    "<html><head></head><body><style>.a{background:url(/wp-content/uploads/2026/07/A7402212-web.jpg-768w.webp)}.b{background:url(/wp-content/uploads/2026/07/A7402212-web.jpg)}</style></body></html>",
  );
  assert.match(html, /url\(\/wp-content\/uploads\/2026\/07\/A7402212-web\.jpg-768w\.webp\)/);
  assert.match(html, /url\(\/wp-content\/uploads\/2026\/07\/A7402212-web\.jpg\.webp\)/);
});

test("photo library: every photo exists, and no generated image is in it", () => {
  for (const p of PHOTOS) {
    assert.ok(readFileSync(new URL(`../public${p.src}`, import.meta.url)).length > 1000, p.src);
    assert.doesNotMatch(p.src, /gemini|chatgpt|generated/i);
  }
});
