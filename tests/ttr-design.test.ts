import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blocks, designTtrContent, footerContact, isTtrBody } from "../lib/site/ttr-design.ts";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { markupTokens } from "../lib/site/optimize.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";
import type { Fields, RenderContext } from "../lib/render/template.ts";

const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const site = buildSiteData(seed);
const pages = seed.filter((d) => d._type === "page") as unknown as PageDoc[];
const ctx: RenderContext = { path: "/", values: {}, image: { projectId: "p", dataset: "d" } };
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };

/** A TTR OS draft as it is saved: page-929's doc and hero, then the body as plain heading and text nodes. */
function ttrPage(body: Fields[]): PageDoc {
  const base = pages.find((p) => p._id === "page-929")!;
  const content = base.content as Fields[];
  const heading = (content[1].children as Fields[])[0];
  const text = (content[1].children as Fields[])[1];
  const nodes = body.map((n, i) =>
    n.h
      ? { ...heading, _key: `h${i}`, title: n.h, tpl: String(heading.tpl).replace(/h2/g, String(n.level || "h2")) }
      : { ...text, _key: `t${i}`, body: [{ _type: "htmlBlock", _key: `b${i}`, html: n.html }] },
  );
  return { ...base, _id: "drafts.ttr-test", path: "/dental-implants-tysons/", content: [content[0], ...nodes] } as PageDoc;
}

const render = (doc: PageDoc) => renderDocument({ kind: "page", doc, ancestors: [] }, site, doc.path!, opts);

test("every page the site already has keeps its exact content (no plain top-level nodes)", () => {
  for (const p of pages) {
    assert.equal(isTtrBody(p.content), false, String(p.path));
    assert.equal(designTtrContent(p.content as Fields[], ctx, site.settings.footer), p.content, String(p.path));
  }
});

test("blocks: wrapper divs are opened, text is kept in order, broken markup is refused", () => {
  const b = blocks('<div class="w"><h2 class="x">A</h2><p>One</p></div><ul><li>x</li></ul>loose');
  assert.deepEqual(b?.map((x) => x.tag), ["h2", "p", "ul", "p"]);
  assert.equal(b?.[0].inner, "A");
  assert.equal(blocks("<p>open <b>bold</p>"), null);
});

test("a TTR OS body gets the site's sections, columns, FAQ accordion, booking band and contact row", () => {
  const doc = ttrPage([
    { html: "<p>Intro words.</p>" },
    { h: "What to expect" },
    { html: "<p>Lead.</p>" },
    { h: "Consultation", level: "h3" },
    { html: "<p>Step one.</p>" },
    { h: "Placement", level: "h3" },
    { html: "<p>Step two.</p>" },
    { h: "Why patients choose us" },
    { html: "<p>First.</p><p>Second.</p>" },
    { h: "Frequently Asked Questions" },
    { h: "Does it hurt?", level: "h3" },
    { html: "<p>Answer one.</p>" },
    { h: "How long does it take?", level: "h3" },
    { html: "<p>Answer two.</p>" },
  ]);
  const html = render(doc);
  // The body's own words are all there, once.
  for (const w of ["Intro words.", "Lead.", "Step one.", "Step two.", "First.", "Second.", "Answer one.", "Answer two."]) assert.equal(html.split(w).length, 2, w);
  // One reading column: the opening answer as a card, then H2 sections with dividers, no photos in the body.
  assert.match(html, /class="ttr-read"><div class="ttr-answer">[\s\S]*Intro words\./);
  assert.equal((html.match(/<section class="ttr-part/g) || []).length, 3);
  const column = html.slice(html.indexOf('class="ttr-read"'), html.indexOf("ttr-contact-row"));
  assert.doesNotMatch(column, /<img\s/);
  // Exactly one appointment band, after the contact row.
  assert.equal((html.match(/ttr-sec ttr-cta"/g) || []).length, 1);
  // Near the end, in order: the trust strip, the FAQ accordion, then the one appointment band.
  const at = (needle: string) => html.indexOf(needle);
  assert.ok(at("ttr-contact-row") < at("ttr-flow ttr-faqs") && at("ttr-flow ttr-faqs") < at('class="e-n-accordion-item"') && at('class="e-n-accordion-item"') < at("ttr-sec ttr-cta"));
  assert.equal((html.match(/<details [^>]*class="e-n-accordion-item"/g) || []).length, 2);
  assert.match(html, /ttr-cta[\s\S]*The Art of Exceptional Smiles[\s\S]*href="\/appointment\/">Schedule Appointment</);
  assert.match(html, /ttr-contact[\s\S]*8280 Greensboro Drive, Unit 105, McLean, VA 22102[\s\S]*Every Other Saturday: 8am – 2pm/);
  // The hero H1 stays the only H1.
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test("a closing booking section becomes the call to action band (no second band)", () => {
  const html = render(ttrPage([{ h: "About" }, { html: "<p>Text.</p>" }, { h: "Schedule your visit today" }, { html: "<p>Call or book online.</p>" }]));
  assert.match(html, /ttr-cta[\s\S]*Schedule your visit today[\s\S]*Call or book online\.[\s\S]*Schedule Appointment/);
  assert.doesNotMatch(html, /The Art of Exceptional Smiles/);
  assert.equal((html.match(/ttr-sec ttr-cta"/g) || []).length, 1);
});

test("bold question paragraphs under a FAQ heading become accordion items", () => {
  const html = render(ttrPage([{ h: "FAQs" }, { html: "<p><strong>Is it safe?</strong></p><p>Yes.</p><p><strong>Is it quick?</strong></p><p>Often.</p>" }]));
  assert.equal((html.match(/class="e-n-accordion-item"/g) || []).length, 2);
});

test("the designed page keeps the page's one small stylesheet (no class the bundle dropped)", () => {
  const html = optimizeHtml(render(ttrPage([{ h: "A" }, { html: "<p>B</p>" }, { h: "FAQ" }, { h: "Q1?", level: "h3" }, { html: "<p>a</p>" }, { h: "Q2?", level: "h3" }, { html: "<p>b</p>" }])));
  assert.equal((html.match(/<link rel="stylesheet"[^>]*href="\/[^"]*"/g) || []).length, 1);
  assert.ok(markupTokens(html).has("ttr-cta"));
});

test("contact row reads the footer", () => {
  const c = footerContact(site.settings.footer);
  assert.equal(c.address, "8280 Greensboro Drive, Unit 105, McLean, VA 22102");
  assert.equal(c.phone, "(703) 442-0442");
  assert.equal(c.hours.length, 4);
});

test("the WebP pass leaves a phone copy URL alone", () => {
  const html = optimizeHtml(
    "<html><head></head><body><style>.a{background:url(/wp-content/uploads/2026/07/A7402212-web.jpg-768w.webp)}.b{background:url(/wp-content/uploads/2026/07/A7402212-web.jpg)}</style></body></html>",
  );
  assert.match(html, /url\(\/wp-content\/uploads\/2026\/07\/A7402212-web\.jpg-768w\.webp\)/);
  assert.match(html, /url\(\/wp-content\/uploads\/2026\/07\/A7402212-web\.jpg\.webp\)/);
});

test("a TTR OS v2 page (migration 0685: hero, then aa20001 holding one aa20003 article) gets the design", () => {
  const base = pages.find((p) => p._id === "page-929")!;
  const content = base.content as Fields[];
  const hero = { ...content[0], children: (content[0].children as Fields[]).filter((c) => c.elId === "aa10002") };
  const article =
    '<h2 style="color:#ffffff;">What to expect</h2><p style="color:#ffffff;">Lead.</p><h2>Frequently Asked Questions</h2><h3>Does it hurt?</h3><p>No.</p><h3>How long?</h3><p>An hour.</p>';
  const body = { ...content[1], children: [{ ...(content[1].children as Fields[])[1], body: [{ _type: "htmlBlock", _key: "b", html: article }] }] };
  const doc = { ...base, _id: "drafts.v2", path: "/dental-implants-tysons/", content: [hero, body] } as PageDoc;
  assert.equal(isTtrBody(doc.content), true);
  const html = render(doc);
  assert.match(html, /ttr-flow/);
  assert.equal((html.match(/class="e-n-accordion-item"/g) || []).length, 2);
  // The article's inline white is overridden inside the designed sections, so headings and text stay readable.
  assert.match(html, /\.ttr-sec \.ttr-text \[style\*="color"\][^{]*\{color:inherit!important\}/);
  assert.equal(html.split("Lead.").length, 2);
});

test("related services become text cards, with no images", () => {
  const html = render(
    ttrPage([
      { h: "About" },
      { html: "<p>Text.</p>" },
      { h: "Related services" },
      { html: '<ul><li><a href="/services/a/">Service A</a>: one line.</li><li><a href="/services/b/">Service B</a>: another.</li></ul>' },
    ]),
  );
  assert.equal((html.match(/class="ttr-card"/g) || []).length, 2);
  const related = html.slice(html.indexOf("ttr-related"), html.indexOf("ttr-contact-row"));
  assert.match(related, /href="\/services\/a\/"/);
  assert.doesNotMatch(related, /<img\s/);
});
