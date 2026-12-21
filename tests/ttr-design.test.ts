import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blocks, designTtrContent, isTtrBody } from "../lib/site/ttr-design.ts";
import { PHOTOS } from "../lib/site/ttr-photos.ts";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";
import { faqs, seoPass } from "../lib/site/seo-pass.ts";
import type { Fields, RenderContext } from "../lib/render/template.ts";
import { fixerSection, ptBlock, ttrDrafts } from "./fixtures/ttr-os.ts";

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

test("home page (TTR-4469): added sections show at the end with the front desk photo and no extra band", () => {
  const home = seed.find((d) => d._type === "page" && d.path === "/")!;
  const content = home.content as Fields[];
  // As in the CMS: the page fixer's section sits before the page's last section ("Smile Reimagined").
  const words = "At Ideal Dental Solutions in McLean, ideal dentistry means personalized care.";
  const added = fixerSection([ptBlock("What does ideal dentistry mean at Ideal Dental Solutions?", "h2"), ptBlock(words)]);
  const withAdded = { ...home, content: [...content.slice(0, -1), added, ...content.slice(-1)] };
  const html = renderAt(seed.map((d) => (d === home ? withAdded : d)), "/");
  const last = String(content[content.length - 1].elId);
  const at = html.indexOf("What does ideal dentistry mean");
  assert.ok(at > html.indexOf(`elementor-element-${last}`), "after the page's own sections");
  assert.ok(at < html.indexOf("</main>"));
  assert.match(html, new RegExp(words.replace(/[.,]/g, "\\$&")));
  assert.match(between(html, "ttr-split-sec", "</section>"), /office-lobby-web\.jpg[^>]*style="object-position:88% 50%"/);
  assert.equal(count(html, /ttr-cta/g) - count(html, /\.ttr-cta/g), 0, "no call to action band");
  assert.ok(/href="tel:[^"]*703[^"]*442[^"]*0442"/.test(html) && html.includes('href="/appointment/"'), "phone and booking links stay");
  // Other pages keep their band.
  assert.equal(count(renderAt(drafts, "/services/cosmetic-dentistry/dental-bonding/"), /ttr-sec ttr-dark ttr-cta/g), 1);
});

test("home page technology photos share one square frame, only where the technology section is", () => {
  const home = renderAt(seed, "/");
  assert.match(home, /<style id="tech-photos">[^<]*vyr-image-wrapper\{position:relative;width:100%;max-width:620px;aspect-ratio:4\/5\}[^<]*object-fit:contain/);
  assert.doesNotMatch(renderAt(seed, "/services/cosmetic-dentistry/dental-bonding/"), /id="tech-photos"/);
});
