// TTR-3659: TTR OS new pages reuse the banner heading widget for their section headings; inside the body container they must not print white.
import { test } from "node:test";
import assert from "node:assert/strict";
import { optimizeHtml } from "../lib/site/optimize.ts";

const page = (body: string) => `<html><head><title>t</title></head><body>${body}</body></html>`;

test("a TTR OS page with the body container gets the heading style once", () => {
  const html = optimizeHtml(page('<div class="elementor-element elementor-element-aa20001"><div class="elementor-element elementor-element-aa10002"><h2 class="elementor-heading-title">A</h2></div></div>'));
  assert.equal(html.split('id="ttr-os-headings"').length - 1, 1);
  assert.match(html, /aa10002 \.elementor-heading-title\{color:#000/);
  assert.equal(optimizeHtml(html).split('id="ttr-os-headings"').length - 1, 1, "running twice adds nothing");
});

test("any other page is unchanged by the heading fix", () => {
  const html = optimizeHtml(page('<div class="elementor-element elementor-element-aa10001"><div class="elementor-element elementor-element-aa10002"><h1>Hero</h1></div></div>'));
  assert.equal(html.includes("ttr-os-headings"), false);
});

test("a TTR OS page carries the design mark on <body> once; other pages never do", () => {
  const ttr = optimizeHtml(`<html><head></head><body class="x"><div class="elementor-element elementor-element-aa20001"></div></body></html>`);
  assert.match(ttr, /<body class="x" data-ttr-design="ideal-v1">/);
  assert.equal(optimizeHtml(ttr).split("data-ttr-design=").length - 1, 1);
  const other = optimizeHtml(`<html><head></head><body class="x"><div class="elementor-element elementor-element-aa10001"></div></body></html>`);
  assert.equal(other.includes("data-ttr-design"), false);
});
