import test from "node:test";
import assert from "node:assert/strict";
import { cleanHref, cleanStyle, sanitizeHtmlBlock } from "../lib/render/htmlBlock.ts";
import { renderPortableText } from "../lib/render/portableText.ts";

// TTR-6111: the HTML kept from WordPress prints with allowed parts only (Alpha #56's list). Made-up blocks shaped like Ideal's.

test("an intro paragraph keeps its words, its bold, its link and its white-on-photo look; the pasted chat classes go", () => {
  const html = `<p class="font-claude-response-body break-words" data-start="1" style="color: #ffffff; font-size: 18px; line-height: 26px; letter-spacing: 0.9px; max-width: 814px;">At <strong>Ideal Dental</strong>, see <a href="https://idealdentalsolutions.com/about-us/">our team</a> &amp; more.</p>`;
  assert.equal(sanitizeHtmlBlock(html), `<p style="color: #ffffff; font-size: 18px; line-height: 26px; letter-spacing: 0.9px; max-width: 814px;">At <strong>Ideal Dental</strong>, see <a href="/about-us/">our team</a> &amp; more.</p>`);
});

test("scripts, frames, forms and event handlers are gone; unsafe links lose the link and keep the words", () => {
  const out = sanitizeHtmlBlock(`<p onclick="steal()">Hi<script>alert(1)</script><iframe src="https://x.test"></iframe></p><a href="javascript:alert(1)">Click</a><a href=" JaVaScRiPt:alert(1)">Two</a><a href="data:text/html,x">Three</a><form><input name="q"></form><img src=x onerror=alert(1)>`);
  assert.equal(out, "<p>Hi</p>ClickTwoThree");
  assert.equal(sanitizeHtmlBlock(`<a href="//evil.test/x">Far</a>`), "Far");
  assert.equal(sanitizeHtmlBlock(`<p>1 &lt;script&gt; 2</p>`), "<p>1 &lt;script&gt; 2</p>", "escaped text stays escaped");
  assert.equal(sanitizeHtmlBlock(`<p style="background:url(javascript:x); color: red; color: #fff; width: expression(1)">x</p>`), `<p style="color: #fff;">x</p>`);
});

test("links: same site made relative, https, tel and mailto kept; http elsewhere and other schemes dropped", () => {
  assert.equal(cleanHref("https://www.idealdentalsolutions.com/appointment/"), "/appointment/");
  assert.equal(cleanHref("http://idealdentalsolutions.com"), "/");
  assert.equal(cleanHref("/about-us/#team"), "/about-us/#team");
  assert.equal(cleanHref("https://maps.google.com/?q=x"), "https://maps.google.com/?q=x");
  assert.equal(cleanHref("tel:+17034420442"), "tel:+17034420442");
  assert.equal(cleanHref("mailto:hello@example.test"), "mailto:hello@example.test");
  assert.equal(cleanHref("http://other.test/"), null);
  assert.equal(cleanHref("java\nscript:alert(1)"), null);
  assert.equal(cleanHref("https://idealdentalsolutions.com.evil.test/"), "https://idealdentalsolutions.com.evil.test/", "another site stays a full https address, never made relative");
  assert.equal(cleanStyle("font-weight: bold; text-decoration: underline; position: fixed"), "font-weight: bold; text-decoration: underline;");
});

test("Elementor wrappers drop and their words stay; text hidden on phones stays hidden on phones; b and i become strong and em", () => {
  const html = `<div class="elementor-element hygienist-wrapper elementor-hidden-mobile elementor-hidden-tablet e-flex" data-settings="{&quot;a&quot;:1}"><div class="e-con-inner"><div class="hygienist-content active"><p>Kaveh is a hygienist.</p></div></div></div>`;
  assert.equal(sanitizeHtmlBlock(html), `<p class="elementor-hidden-mobile elementor-hidden-tablet">Kaveh is a hygienist.</p>`);
  assert.equal(sanitizeHtmlBlock(`<div><span style="font-size: 16px;">☎</span> <b>Call</b> <i>now</i></div>`), "☎ <strong>Call</strong> <em>now</em>");
  assert.equal(sanitizeHtmlBlock(`<table class="x"><tbody><tr><th>A</th><td style="text-align: center">1</td></tr></tbody></table><ul><li>One</li></ul>`), `<table><tbody><tr><th>A</th><td style="text-align: center;">1</td></tr></tbody></table><ul><li>One</li></ul>`);
});

test("rich text prints its HTML blocks through the allow-list; the migration's round trip can still ask for the HTML as stored", () => {
  const blocks = [{ _type: "htmlBlock" as const, html: `<p class="x" style="font-size: 18px;">Hello<script>x()</script></p>` }];
  assert.equal(renderPortableText(blocks), `<p style="font-size: 18px;">Hello</p>`);
  assert.equal(renderPortableText(blocks, { raw: true }), blocks[0].html);
});
