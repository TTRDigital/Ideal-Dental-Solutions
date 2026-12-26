// The call links and the leftover lines are mended on the rendered page, whatever the CMS holds (lib/site/page-mends.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { linkPhone, mendPage, withoutUnansweredQuestions } from "../lib/site/page-mends.ts";
import { buildSiteData, resolvePath, type SeedDoc } from "../lib/site/local.ts";
import { renderDocument } from "../lib/site/render.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";

const docs = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const site = buildSiteData(docs);
const render = (path: string) => optimizeHtml(renderDocument(resolvePath(docs, path)!, site, path, { projectId: "p", dataset: "d", recaptchaSiteKey: "" }));
const visible = (html: string) => html.slice(html.indexOf("<body")).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "");
const unlinked = (html: string) => html.replace(/<a href="tel:\+17034420442" style="color:inherit[^>]*>([^<]*)<\/a>/g, "$1");
const plainNumbers = (html: string) => (visible(html).replace(/<a\b[\s\S]*?<\/a>/g, "").match(/442-0442/g) || []).length;
const callLinks = (html: string) => (visible(html).match(/<a href="tel:\+17034420442" style=/g) || []).length;

const PAGES = docs.filter((d) => d._type === "page" && d.path && (d.content || d.body)).map((d) => d.path as string);

test("home, the booking page and every footer: the number calls, and nothing else changes", () => {
  for (const path of PAGES) {
    const before = render(path);
    const after = linkPhone(before, path);
    assert.equal(unlinked(after), before, path);
    const footer = after.slice(after.lastIndexOf("<footer data-elementor-type"));
    assert.equal(plainNumbers(`<body>${footer}`), 0, `${path} footer`);
    assert.equal(linkPhone(after, path), after, `${path}: a second pass changes nothing`);
    assert.doesNotMatch(after, /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<a\b/, `${path}: no link inside a link`);
  }
  assert.equal(plainNumbers(render("/appointment/")), 2);
  assert.equal(plainNumbers(linkPhone(render("/appointment/"), "/appointment/")), 0);
  assert.equal(plainNumbers(linkPhone(render("/"), "/")), 0);
});

test("only plain text is linked: not a link, a script, an attribute, the head or another page's text", () => {
  const html = '<head><title>(703) 442-0442</title></head><body><a href="tel:1"><b>(703) 442-0442</b></a><script>"(703) 442-0442"</script><img alt="(703) 442-0442"><!-- (703) 442-0442 --><p>&nbsp;(703)&nbsp;442-0442</p></body>';
  const out = linkPhone(html, "/appointment/");
  assert.equal(callLinks(out), 1);
  assert.match(out, /<p>&nbsp;<a href="tel:\+17034420442"[^>]*>\(703\)&nbsp;442-0442<\/a><\/p>/);
  assert.equal(linkPhone(html, "/about-us/"), html);
});

test("Tysons and Falls Church no longer say what people search for, also when the CMS holds the old words", () => {
  const old = "<body><p>These are the services people in Tysons search for most often.</p><p>Gum graft surgery is one of the services people in Falls Church search for most often. We provide:</p></body>";
  assert.equal(mendPage(old, "/x/"), "<body><p>We provide these services for patients in Tysons.</p><p>For patients from Falls Church, we provide:</p></body>");
  for (const path of ["/locations/tysons/", "/locations/falls-church/"]) assert.doesNotMatch(render(path), /search for most often/);
});

const VENEERS = "/locations/mclean/porcelain-dental-veneers/";

test("McLean veneers: the unanswered questions go, the answered ones and the insurance logos stay", () => {
  const before = render(VENEERS);
  const after = withoutUnansweredQuestions(before);
  assert.match(before, /we have compiled answers/);
  assert.doesNotMatch(after, /we have compiled answers|Common Patient Questions|FAQs About Porcelain Dental Veneers|What is the cost of maintenance/);
  const count = (h: string, re: RegExp) => (h.match(re) || []).length;
  for (const re of [/<details\b/g, /<img\b/g, /<a\b/g, /<form\b/g]) assert.equal(count(after, re), count(before, re), String(re));
  assert.equal(count(after, /<div\b/g) - count(after, /<\/div>/g), count(before, /<div\b/g) - count(before, /<\/div>/g));
  // Only that one stretch is gone.
  const at = [...before].findIndex((c, i) => c !== after[i]);
  assert.ok(before.endsWith(after.slice(at)));
});

test("McLean veneers: if the practice answers or changes the questions in the CMS, they stay", () => {
  const before = render(VENEERS);
  for (const [from, to] of [
    ["How much do veneers cost?</span>", "We tell you the cost first.</span>"],
    ["How much do veneers cost?</span>", '<a href="/x/">How much do veneers cost?</a></span>'],
    ["Common Patient Questions", "Our answers"],
    ["we have compiled answers", "we have written answers"],
  ]) {
    const changed = before.replace(from, to);
    assert.notEqual(changed, before);
    assert.equal(withoutUnansweredQuestions(changed), changed, to);
  }
});

test("no other page changes, apart from the footer number", () => {
  for (const path of PAGES.filter((p) => !["/", "/appointment/", VENEERS].includes(p))) {
    const before = render(path);
    assert.equal(unlinked(mendPage(before, path)), before, path);
  }
});
