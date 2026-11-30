import test from "node:test";
import assert from "node:assert/strict";
import { REVIEW_BAR_SRC, isPreviewDeployment, withReviewBar } from "../lib/site/review-bar.ts";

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
