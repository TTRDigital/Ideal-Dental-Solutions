import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findLoose, replaceAcrossSpans, replaceInHtml, withAddition, type PageAdditionDoc } from "../lib/content-page.ts";
import { renderDocument, type PageDoc } from "../lib/site/render.ts";
import { buildSiteData, type SeedDoc } from "../lib/site/local.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";
import { seoPass } from "../lib/site/seo-pass.ts";
import { newPage, ptBlock } from "./fixtures/ttr-os.ts";

// TTR-5654: the page fixer's first-sentence swaps stopped on four engine pages ("The site doesn't show the page's firstSentence
// from its addition"). TTR OS reads the sentence off the live page (entities decoded, spaces collapsed), so the stored words can
// differ only in those ways; and on the engine page template the first paragraph TTR OS read was the hero's address line.

const span = (text: string, marks: string[] = [], _key = text.slice(0, 4)) => ({ _type: "span", _key, text, marks });
const words = (kids: { text?: string }[]) => kids.map((k) => k.text).join("");

test("loose match: spaces, non-breaking spaces and curly quotes; letters and punctuation must still match", () => {
  assert.deepEqual(findLoose("We\u00a0offer  teeth\ncleaning.", "We offer teeth cleaning."), { at: 0, end: 25 });
  assert.ok(findLoose("Dr. Adili\u2019s office \u201cIdeal\u201d", "Dr. Adili's office \"Ideal\""));
  assert.ok(findLoose("Dr. Adili's office", "Dr. Adili\u2019s office"), "either side may be curly");
  assert.ok(findLoose("Fish &amp; chips", "Fish & chips"), "entities decoded");
  assert.equal(findLoose("We offer teeth cleanings.", "We offer teeth cleaning!"), null, "punctuation still counts");
  assert.equal(findLoose("We offer tooth cleaning.", "We offer teeth cleaning."), null, "one letter off is no match");
  assert.equal(findLoose("anything", "   "), null, "nothing to look for");
});

test("Portable Text: the sentence is found despite double and non-breaking spaces, and only it is replaced", () => {
  const kids = [span("Ideal Dental Solutions\u00a0offers  teeth cleaning in McLean. "), span("Book today.")];
  const out = replaceAcrossSpans(kids, "Ideal Dental Solutions offers teeth cleaning in McLean.", "New opening words.");
  assert.ok(out);
  assert.equal(words(out!), "New opening words. Book today.");
});

test("Portable Text: across a link span with a curly apostrophe, the marks before and after are kept", () => {
  const kids = [span("This page explains what a "), span("dentist\u2019s cleaning", ["k3"]), span(" is, and how often to come in. More text.")];
  const out = replaceAcrossSpans(kids, "This page explains what a dentist's cleaning is, and how often to come in.", "A new sentence.");
  assert.ok(out);
  assert.equal(words(out!), "A new sentence. More text.");
  assert.equal(out!.at(-1)!.text, " More text.");
});

test("Portable Text: a near miss changes nothing", () => {
  const kids = [span("We offer teeth cleaning in McLean.")];
  assert.equal(replaceAcrossSpans(kids, "We offer teeth cleaning in Tysons.", "Nope."), null);
});

test("HTML: entities, curly quotes, non-breaking spaces and tags inside the sentence", () => {
  const html = '<p>Ideal&nbsp;Dental&rsquo;s team &amp; <strong>Dr.&nbsp;Adili</strong> offer <a href="/x/">teeth\n  cleaning</a> in McLean. Call us.</p>';
  const out = replaceInHtml(html, "Ideal Dental's team & Dr. Adili offer teeth cleaning in McLean.", "New words & more.");
  assert.equal(out, "<p>New words &amp; more. Call us.</p>");
});

test("HTML: only the exact sentence is replaced, the first time it appears", () => {
  const html = "<p>Same words. Same words. Other.</p>";
  assert.equal(replaceInHtml(html, "Same words.", "New."), "<p>New. Same words. Other.</p>");
  assert.equal(replaceInHtml("<p>Same word.</p>", "Same words.", "New."), null);
});

// The engine page template, end to end: the addition's sentence shows in the first paragraph TTR OS reads.
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const opts = { projectId: "ncba5cqx", dataset: "production", origin: "https://idealdentalsolutions.com" };
const opening = "Ideal Dental Solutions offers teeth cleaning at its office in McLean, for patients in McLean and Tysons. To book, call us.";
const docs = [...seed, newPage(seed, "fs", "/teeth-cleaning-test/", "Teeth Cleaning in McLean", [
  { text: [ptBlock(opening)] }, { h: "What is a teeth cleaning?", level: "h2" }, { text: [ptBlock("Part one of the page.")] },
])];
function render(add: PageAdditionDoc | null) {
  const doc = docs.findLast((d) => d._type === "page" && d.path === "/teeth-cleaning-test/") as unknown as PageDoc;
  const resolved = withAddition({ kind: "page" as const, doc, ancestors: [] }, add);
  return seoPass(optimizeHtml(renderDocument(resolved, buildSiteData(docs), "/teeth-cleaning-test/", opts)));
}
/** The first paragraph the way TTR OS reads it (lib/agents/seo/html.ts): the first <p> in <main> with at least 8 words. */
function firstParagraph(html: string): string {
  const main = html.slice(html.indexOf("<main"), html.lastIndexOf("</main>"));
  const ps = [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim());
  return ps.find((p) => p.split(/\s+/).length >= 8) || "";
}

test("engine page template: the first paragraph is the page's opening words, not the hero's address line", () => {
  const html = render(null);
  assert.match(html, /class="tp-hero-p">Ideal Dental Solutions, /, "the address line is still in the hero");
  assert.ok(firstParagraph(html).startsWith("Ideal Dental Solutions offers teeth cleaning"), firstParagraph(html));
});

test("engine page template: the addition's first sentence replaces that sentence, and it is what TTR OS reads first", () => {
  const from = "Ideal Dental Solutions offers teeth cleaning at its office in McLean, for patients in McLean and Tysons.";
  const html = render({ _id: "drafts.pageAddition-test", path: "/teeth-cleaning-test/", firstSentence: { from: from.replace(" in McLean,", "\u00a0in  McLean,"), to: "Teeth cleaning in McLean at Ideal Dental Solutions, close to Tysons." } });
  assert.ok(firstParagraph(html).startsWith("Teeth cleaning in McLean at Ideal Dental Solutions, close to Tysons. To book, call us."), firstParagraph(html));
  assert.ok(!html.includes(from), "the old sentence is gone");
});
