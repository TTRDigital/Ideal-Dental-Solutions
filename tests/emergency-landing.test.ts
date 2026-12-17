import test from "node:test";
import assert from "node:assert/strict";
import { emergencyLandingHtml } from "../lib/site/landing-emergency.ts";

const html = emergencyLandingHtml("https://idealdentalsolutions.com");
const text = html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/g, " ");

test("the emergency landing page calls the locked number and the McLean office only", () => {
  assert.match(html, /href="tel:\+17034420442"/);
  assert.ok(text.includes("8280 Greensboro Drive, Unit 105, McLean, VA 22102"));
  assert.ok(!/arlington|clarendon/i.test(text));
});

test("no wording the practice has not confirmed (brain rules)", () => {
  assert.ok(!/same[- ]day|24\s*\/\s*7|24 hours|walk[- ]in|open now|no wait/i.test(text), "no same-day, 24/7 or walk-in wording");
  assert.ok(!/insurance|medicare|financing|payment plan|carecredit|free (exam|consult)/i.test(text), "no insurance or payment lines");
  assert.ok(!/guarantee|best dentist|#1|painless|pain-free/i.test(text), "no claims about results");
});

test("it carries the homepage sections: address on top, before and after photos, Google reviews", () => {
  assert.match(html, /<div class="bar">.*8280 Greensboro Drive, Unit 105, McLean, VA 22102/);
  assert.ok((html.match(/ba-\d+\.png\.webp/g) || []).length >= 8);
  assert.ok(text.includes("Before and After Photos") && text.includes("What patients say on Google"));
});

test("the page is not indexed and has one h1", () => {
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
});

test("the form posts to the site's own handler and is guarded", () => {
  assert.match(html, /name="action" value="elementor_pro_forms_send_form"/);
  assert.match(html, /name="ttr_ft"/);
  assert.match(html, /<dialog id="req"/);
  assert.ok((html.match(/data-open/g) || []).length >= 3, "request an appointment opens the pop-up form");
  assert.match(html, /name="website_url"/);
  assert.match(html, /\/wp-admin\/admin-ajax\.php/);
  assert.match(html, /generate_lead/);
});
