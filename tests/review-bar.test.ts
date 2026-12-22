import test from "node:test";
import assert from "node:assert/strict";
import { EDIT_BAR_SRC, REVIEW_BAR_SRC, isPreviewDeployment, withEditBar, withReviewBar } from "../lib/site/review-bar.ts";

const page = "<html><head></head><body><p>x</p></body></html>";

test("review links get the TTR OS editing bar once, before </body>", () => {
  const html = withReviewBar(page, true);
  assert.equal(html.split(REVIEW_BAR_SRC).length, 2);
  assert.match(html, /<script defer src="https:\/\/ttr-portal\.vercel\.app\/api\/site\/notes\/bar"><\/script>\n<\/body>/);
  assert.equal(withReviewBar(html, true), html);
});

test("normal visitors get nothing", () => {
  assert.equal(withReviewBar(page, false), page);
});

test("only a Vercel preview deployment counts as one", () => {
  const before = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "production";
  assert.equal(isPreviewDeployment(), false);
  process.env.VERCEL_ENV = "preview";
  assert.equal(isPreviewDeployment(), true);
  if (before === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = before;
});

test("the drafts preview also gets the portal's edit bar once, and keeps the review bar", () => {
  const html = withEditBar(withReviewBar(page, true), true);
  assert.equal(html.split(EDIT_BAR_SRC).length, 2);
  assert.equal(html.split(REVIEW_BAR_SRC).length, 2);
  assert.match(html, /<script defer src="https:\/\/portal\.ttrdigitalmarketing\.com\/api\/site\/edit\/bar"><\/script>\n<\/body>/);
  assert.equal(withEditBar(html, true), html);
  assert.equal(withEditBar(page, false), page);
});
