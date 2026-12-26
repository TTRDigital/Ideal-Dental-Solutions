import test from "node:test";
import assert from "node:assert/strict";
import { postFromSanity, resolveBlog, resolvePostDraft, type PostDraft } from "../lib/site/blog.ts";
import { layoutArticle } from "../lib/site/blog-layout.ts";
import { posts, type BlogPost } from "../content/blog/posts.ts";
import type { PageDoc } from "../lib/site/render.ts";
import { ptBlock } from "./fixtures/ttr-os.ts";

// Articles TTR OS writes in Sanity (one run of text with its headings inside) get the design of the nine repo posts.
const doc = (d: PostDraft) => resolvePostDraft(d)!.doc as PageDoc & { blogHtml: string };
const html = (body: unknown[], extra: PostDraft = {}) => doc({ title: "A Dental Exam", slug: "a-dental-exam", publishedAt: "2026-12-20", body, ...extra }).blogHtml;
const count = (hay: string, needle: string | RegExp) => hay.split(needle).length - 1;
const words = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const item = (text: string, kind: "bullet" | "number" = "bullet") => ptBlock(text, "normal", kind);

const ARTICLE = [
  ptBlock("By Ideal Dental Solutions"),
  ptBlock("An exam checks your teeth and gums."),
  ptBlock("Here is what to expect."),
  ptBlock("Before you arrive", "h2"),
  ptBlock("Bring a list of medicines."),
  item("Your ID"),
  item("Your insurance card"),
  ptBlock("What happens, step by step", "h2"),
  item("X-rays", "number"),
  item("A look at your gums", "number"),
  ptBlock("After the visit", "h2"),
  ptBlock("We go over the results & next steps."),
  ptBlock("Frequently asked questions", "h2"),
  ptBlock("Does it hurt?", "h3"),
  ptBlock("Most people feel nothing."),
  ptBlock("How long does it take?", "h3"),
  ptBlock("Often under an hour."),
  ptBlock("Ready to book?", "h2"),
  ptBlock("Call us today."),
];

test("a TTR OS article has headed sections and a contents list that reaches each one", () => {
  const out = html(ARTICLE);
  const ids = [...out.matchAll(/<h2 id="([^"]+)" class="ib-h2">/g)].map((m) => m[1]);
  assert.deepEqual(ids.slice(0, 5), ["before-you-arrive", "what-happens-step-by-step", "after-the-visit", "frequently-asked-questions", "ready-to-book"]);
  for (const id of ids.slice(0, 5)) assert.equal(count(out, `<a href="#${id}">`), 2, `${id}: phone and desktop contents`);
  assert.equal(count(out, /<h1[\s>]/), 1);
  assert.doesNotMatch(out, /<h2>/, "no unstyled heading left");
});

test("the opening paragraph is the short answer, once, and the repeated byline is left out", () => {
  const out = html(ARTICLE);
  assert.match(out, /class="ib-eyebrow">In short<\/div><p>An exam checks your teeth and gums\.<\/p><\/div>/);
  assert.equal(count(out, "An exam checks your teeth and gums."), 1);
  assert.match(out, /<section>\s*<p>Here is what to expect\.<\/p>/);
  assert.doesNotMatch(out, /<p>By Ideal Dental Solutions<\/p>/);
  // Another author's or reviewer's line stays.
  assert.match(html([ptBlock("Reviewed by the clinical team"), ...ARTICLE.slice(1)]), /Reviewed by the clinical team/);
  // An excerpt is the short answer; the opening words then stay in the article, unless they are the same.
  assert.match(html(ARTICLE, { excerpt: "A short version." }), /In short<\/div><p>A short version\.<\/p>[\s\S]*<section>\s*<p>An exam checks/);
  assert.equal(count(html(ARTICLE, { excerpt: "An exam checks your teeth and gums." }), "<p>An exam checks your teeth and gums.</p>"), 1);
});

test("questions are the accordion, numbered lists the steps card, and the booking band comes mid-article", () => {
  const out = html(ARTICLE);
  assert.equal(count(out, '<details class="ib-faq'), 2);
  assert.equal(count(out, '<details class="ib-faq ib-cardbox" open>'), 1);
  assert.match(out, /<summary><h3>Does it hurt\?<\/h3>[\s\S]*?<div class="ib-faq-answer"><p>Most people feel nothing\.<\/p><\/div>/);
  assert.match(out, /<ol class="ib-steps"><li>X-rays<\/li>/);
  assert.ok(out.indexOf('class="ib-band"') < out.indexOf("Ready to book?</h2>"));
});

test("every word is printed, in order", () => {
  const out = words(html(ARTICLE).replace(/<details class="ib-toc[\s\S]*?<\/details>|<aside[\s\S]*?<\/aside>/g, " "));
  let at = 0;
  for (const b of ARTICLE.slice(1)) {
    const text = words(String((b.children as { text: string }[])[0].text)).replace(/&/g, "&amp;");
    const next = out.indexOf(text, at);
    assert.ok(next >= at && next !== -1, text);
    at = next + text.length;
  }
});

const FAQ = [ptBlock("Short answer."), ptBlock("Questions", "h2"), ptBlock("Does it hurt?", "h3"), ptBlock("Rarely."), ptBlock("Can I eat?", "h3"), ptBlock("Yes, soft food.")];
const lastAnswer = (out: string) => /<div class="ib-faq-answer">((?:(?!<div class="ib-faq-answer">)[\s\S])*?)<\/div>\s*<\/details><\/div>([\s\S]*?)<\/section>/.exec(out)!.slice(1).map((s) => s.trim());

test("the article's closing words stay in view below the questions", () => {
  const book = "If you are in McLean or Tysons, bring your questions. Book your appointment today.";
  const visit = "Come in. Book a visit at our McLean office.";
  const note = "This article is general information, not medical advice.";
  for (const closing of [[book], [visit], [note], [book, note]]) {
    const printed = closing.map((t) => `<p>${t}</p>`).join("");
    assert.deepEqual(lastAnswer(html([...FAQ, ...closing.map((t) => ptBlock(t))])), ["<p>Yes, soft food.</p>", printed]);
  }
  const link = { _type: "htmlBlock", html: '<p>Near Tysons? <a href="/appointment/">Come in</a>.</p>' };
  assert.deepEqual(lastAnswer(html([...FAQ, link, ptBlock("")])), ["<p>Yes, soft food.</p>", link.html]);
  // The same when another section follows.
  assert.deepEqual(lastAnswer(html([...FAQ, ptBlock(visit), ptBlock("Sources", "h2"), ptBlock("x")])), ["<p>Yes, soft food.</p>", `<p>${visit}</p>`]);
});

test("an answer keeps its own words: a second paragraph, a warning, an only paragraph", () => {
  const warning = "If you have trouble breathing, call 911. Do not book a visit.";
  assert.deepEqual(lastAnswer(html([...FAQ, ptBlock("Avoid nuts for a day.")])), ["<p>Yes, soft food.</p><p>Avoid nuts for a day.</p>", ""]);
  assert.deepEqual(lastAnswer(html([...FAQ, ptBlock(warning)])), [`<p>Yes, soft food.</p><p>${warning}</p>`, ""]);
  assert.deepEqual(lastAnswer(html([...FAQ.slice(0, -1), ptBlock("Book a visit and ask.")])), ["<p>Book a visit and ask.</p>", ""]);
});

test("the appointment box never follows a section that sends people to an emergency room, unless all of them do", () => {
  const boxAfter = (sections: number, urgent: number[], title = "S") => {
    const body = Array.from({ length: sections }, (_, i) => [ptBlock(`${title}${i + 1}`, "h2"), ptBlock(urgent.includes(i + 1) ? "Swelling or fever needs an emergency room or 911, not a routine call." : "Text.")]);
    const out = html(body.flat());
    assert.equal(count(out, 'class="ib-band"'), 1);
    return count(out.slice(0, out.indexOf('class="ib-band"')), 'class="ib-h2"');
  };
  assert.deepEqual([boxAfter(7, []), boxAfter(5, []), boxAfter(7, [2])], [4, 3, 4], "the usual place");
  assert.deepEqual([boxAfter(7, [4]), boxAfter(7, [4, 5]), boxAfter(5, [3])], [5, 6, 4], "the next calm section");
  assert.deepEqual([boxAfter(7, [4, 5, 6, 7]), boxAfter(3, [3])], [7, 3], "the end");
  assert.equal(boxAfter(7, [], "Emergencies "), 7, "a heading counts too");
});

test("a video, embed or picture alone above the first heading is printed", () => {
  for (const embed of ['<iframe src="https://example.com/v"></iframe>', '<video src="/a.mp4"></video>', '<img src="/a.jpg" alt="">', "<hr>"]) {
    const block = { _type: "htmlBlock", html: embed };
    const out = html([ptBlock("Short answer."), block, ptBlock("One", "h2"), ptBlock("x")]);
    assert.ok(out.includes(`<section>\n\t${embed}\n</section>`), embed);
    // Before the first words too, and before a repeated author line.
    assert.ok(html([block, ptBlock("By Ideal Dental Solutions"), ptBlock("One", "h2"), ptBlock("x")]).includes(embed), embed);
  }
  const blank = html([ptBlock("Short answer."), ptBlock(""), { _type: "htmlBlock", html: "<!-- note -->" }, ptBlock("One", "h2"), ptBlock("x")]);
  assert.doesNotMatch(blank, /<section>/, "nothing to print, no empty section");
});

test("an opening that repeats the title is left out, and a reviewer's line is not the short answer", () => {
  const out = html([ptBlock("A Dental Exam", "h1"), ...ARTICLE]);
  assert.equal(count(out, "A Dental Exam</h"), 1);
  assert.match(out, /In short<\/div><p>An exam checks/);
  const reviewed = html([ptBlock("Medically reviewed by the clinical team"), ptBlock("One", "h2"), ptBlock("x")]);
  assert.match(reviewed, /<section>\s*<p>Medically reviewed by the clinical team<\/p>/);
  assert.doesNotMatch(reviewed, /In short/);
});

test("every contents link has an address of its own and words to show", () => {
  const heads = ["Cost", "Cost", "Cost 2", "Main", "Related title", "\u6b6f\u79d1", "\u4fa1\u683c"];
  const out = html([...heads.flatMap((h) => [ptBlock(h, "h2"), ptBlock("x")]), { _type: "htmlBlock", html: '<h2><img src="/a.jpg" alt=""></h2><p>x</p>' }]);
  const ids = [...out.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, ids.join(" "));
  const links = [...out.matchAll(/<li><a href="#([^"]*)"><span aria-hidden="true">\d+<\/span>([^<]*)<\/a>/g)];
  assert.equal(links.length, heads.length * 2);
  for (const [, id, label] of links) assert.ok(label && ids.includes(id), `${id}: ${label}`);
});

test("title, description, structured data and reading time are made from the post as saved", () => {
  const d: PostDraft = { title: "A Dental Exam", slug: "a-dental-exam", publishedAt: "2026-12-20", body: ARTICLE };
  const seo = doc(d).seo!;
  const saved = postFromSanity(d)!;
  assert.equal(saved.sections.length, 1);
  assert.equal(seo.description, saved.description);
  const graph = JSON.parse(String(seo.schema))["@graph"] as { "@type": string; wordCount?: number }[];
  assert.ok(!graph.some((n) => n["@type"] === "FAQPage"));
  assert.equal(graph.find((n) => n["@type"] === "Article")!.wordCount, words([saved.answer, saved.sections[0].html].join(" ").replace(/<[^>]+>/g, "")).split(" ").length);
});

test("text that cannot be divided prints as it is, without an empty contents box", () => {
  const plain = html([ptBlock("One paragraph."), ptBlock("Another.")]);
  assert.match(plain, /<section>\s*<p>One paragraph\.<\/p><p>Another\.<\/p>/);
  assert.doesNotMatch(plain, /In this article<\/span>|id="toc-title"/);
  const opts = { answer: "", printed: [], accordion: () => "" };
  assert.equal(layoutArticle("<p>One <h2>Broken</p></h2>", opts), null);
  assert.equal(layoutArticle("<div><h2>Inside a box</h2></div>", opts), null);
});

test("links in headings, boxes, tables and nested lists keep their markup; repeated headings get their own address", () => {
  const opts = { answer: "", printed: [], accordion: () => "" };
  const table = '<div class="box" id="prices"><table><tr><td>a</td></tr></table></div>';
  const got = layoutArticle(`<p>Lead.</p><h2 style="color:#fff">See <a href="/x/">bonding</a></h2>${table}<ul><li>One<ol><li>In</li></ol></li></ul><h2>Cost</h2><p>a<br>b</p><h2>Cost</h2><p>c</p>`, opts)!;
  assert.equal(got.answer, "<p>Lead.</p>");
  assert.deepEqual(got.sections[0], { title: 'See <a href="/x/">bonding</a>', html: `${table}<ul><li>One<ol><li>In</li></ol></li></ul>` });
  const out = html([ptBlock("Cost", "h2"), ptBlock("a"), ptBlock("Cost", "h2"), ptBlock("b")]);
  assert.match(out, /<h2 id="cost" [\s\S]*<h2 id="cost-2" /);
});

test("the nine repo posts are printed from their own parts", () => {
  for (const p of posts as BlogPost[]) {
    const out = (resolveBlog(`/blog/${p.slug}/`)!.doc as PageDoc & { blogHtml: string }).blogHtml;
    assert.ok(out.includes(`In short</div>${p.answer}</div>`), p.slug);
    for (const s of p.sections) assert.ok(out.includes(s.html), `${p.slug}: ${s.heading}`);
    assert.equal(count(out, '<details class="ib-faq'), p.faq.length, p.slug);
  }
});
