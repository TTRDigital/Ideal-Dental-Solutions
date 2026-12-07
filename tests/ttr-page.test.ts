import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { markupTokens, optimizeHtml } from "../lib/site/optimize.ts";
import { faqs, seoPass } from "../lib/site/seo-pass.ts";
import { DIRECTION, relatedServices } from "../lib/site/ttr-page.ts";
import { newPage, ptBlock, ttrDrafts } from "./fixtures/ttr-os.ts";

// TTR-3659: the content page template for new TTR OS pages (both directions share these checks).
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };
function renderAt(docs: SeedDoc[], path: string) {
  const doc = docs.findLast((d) => d._type === "page" && d.path === path) as unknown as PageDoc;
  return seoPass(optimizeHtml(renderDocument({ kind: "page", doc, ancestors: [] }, buildSiteData(docs), path, opts)));
}
const count = (html: string, re: RegExp) => (html.match(re) || []).length;
const main = (html: string) => html.slice(html.indexOf('<main id="main"'), html.lastIndexOf("</main>"));

const items = [
  { text: [ptBlock("Opening answer.")] },
  { h: "What is a dental implant?", level: "h2" },
  { text: [ptBlock("Part one."), ptBlock("One", "normal", "bullet"), ptBlock("Two", "normal", "bullet")] },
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
// Direction B's "On this page" list repeats the H2 titles; it is left out of the word checks.
// The Article data repeats the H1 as its headline; also left out.
const html = main(full)
  .replace(/<nav class="tp-b-toc"[\s\S]*?<\/nav>/, "")
  .replace(/<script type="application\/ld\+json" id="ttr-article">[\s\S]*?<\/script>/, "");

test(`direction ${DIRECTION}: every word once, in the writer's order; one H1`, () => {
  const order = ["Dental Implants in Tysons, VA", "Opening answer.", "What is a dental implant?", "Part one.", "How the process works", "Step one.", "Step two.", "Does it hurt?", "Answer one.", "Answer two.", "Schedule your visit", "Call or book online."];
  let at = 0;
  for (const w of order) {
    assert.equal(html.split(w).length, 2, w);
    assert.ok(html.indexOf(w) >= at, w);
    at = html.indexOf(w);
  }
  assert.equal(count(full, /<h1[\s>]/g), 1);
  assert.doesNotMatch(html, /elementor-element-aa10001|elementor-element-aa20001/);
});

test("hero: a practice photo loaded first and preloaded, the H1, the booking link and the phone", () => {
  const hero = /<img class="tp-hero-img"[^>]*>/.exec(html)?.[0] || "";
  assert.match(hero, /src="\/wp-content\/uploads\/2026\/07\/(treatment-room|office-lobby)-web\.jpg\.webp"/);
  assert.match(hero, /fetchpriority="high"/);
  assert.doesNotMatch(hero, /loading="lazy"/);
  assert.match(hero, /768w/);
  assert.match(full, /<link id="ttr-hero-preload" rel="preload" as="image" imagesrcset="[^"]*768w/);
  assert.match(html, /href="\/appointment\/">Schedule Appointment</);
  assert.match(html, /href="tel:\+17034420442"/);
});

test("short answer card, trust row, About the author, Article data", () => {
  assert.match(html, /class="tp-answer"><p class="tp-card-h">In short<\/p>[\s\S]*Opening answer\./);
  assert.match(html, /DDS, Georgetown University[\s\S]*href="\/locations\/tysons\/">Tysons</);
  assert.match(html, /aria-label="About the author"[\s\S]*received his DDS from Georgetown University/);
  const ld = /<script type="application\/ld\+json" id="ttr-article">([\s\S]*?)<\/script>/.exec(full)?.[1] || "{}";
  const article = JSON.parse(ld);
  assert.equal(article["@type"], "Article");
  assert.equal(article.headline, "Dental Implants in Tysons, VA");
  assert.equal(article.author.name, "Ideal Dental Solutions");
});

test("the dentist's byline, the FAQ, related services and the address and hours", () => {
  assert.match(html, /class="tp-by-photo" src="\/wp-content\/uploads\/2026\/05\/img-2364234-269x300\.png\.webp"/);
  assert.match(html, /href="\/dr-mehdi-adili\/">Dr\. Mehdi S\. Adili, DDS</);
  assert.equal(count(html, /<details class="ttr-q"/g), 2);
  assert.deepEqual(
    faqs(full).map((f) => f.q),
    ["Does it hurt?", "How long does it last?"],
  );
  assert.equal(count(html, /class="tp-rel-card"/g), 3);
  assert.match(html, /8280 Greensboro Drive, Unit 105, McLean, VA 22102/);
  assert.match(html, /Every other Saturday/);
  assert.match(html, /class="tp-part"[\s\S]*Consultation/);
});

test("images below the hero load lazily and all have alt text", () => {
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((t) => /class="tp-/.test(t) && !/tp-hero-img/.test(t));
  assert.ok(imgs.length >= 4);
  for (const t of imgs) {
    assert.match(t, /loading="lazy"/, t);
    assert.match(t, /\balt="[^"]+"/, t);
    assert.match(t, /width="\d+" height="\d+"|height="\d+"[^>]*width="\d+"/, t);
  }
});

test("related services: on topic, never the page itself, three different photos", () => {
  const r = relatedServices("Tooth extractions in Tysons", "extraction gap implant bridge", "/services/restorative-dentistry/tooth-extractions/");
  assert.equal(r.length, 3);
  assert.ok(!r.some((s) => s.path === "/services/restorative-dentistry/tooth-extractions/"));
  assert.equal(new Set(r.map((s) => s.photo)).size, 3);
  const c = relatedServices("Dental Checkups and Exams in McLean", "checkup exam x-rays cleaning");
  assert.equal(c[0].title, "Dental Checkups & Exams");
});

test("the page keeps its one small stylesheet; the three stand-in pages render with the mark", () => {
  assert.equal(count(full, /<link rel="stylesheet"[^>]*href="\/[^"]*"/g), 1);
  assert.ok(markupTokens(full).has("tp-hero-img"));
  const drafts = ttrDrafts(seed);
  for (const p of ["/cosmetic-dentistry-cost/", "/same-day-dentures/", "/dental-implants-tysons/"]) {
    const page = renderAt(drafts, p);
    assert.match(page, /<body data-ttr-design="ideal-v2"/, p);
    assert.equal(count(page, /<h1[\s>]/g), 1, p);
  }
});
