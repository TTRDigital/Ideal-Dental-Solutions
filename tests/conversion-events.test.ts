// TTR-3566: the rebuilt site sent no phone-tap or form-lead events to Google Analytics. The script goes in with the tracking, once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { withTracking, CONVERSION_SCRIPT } from "../lib/site/tracking.ts";

test("every page with tracking carries the conversion events, once", () => {
  const html = withTracking("<html><head></head><body></body></html>");
  assert.equal(html.split(CONVERSION_SCRIPT).length - 1, 1);
  assert.match(html, /phone_call_click/); assert.match(html, /generate_lead/); assert.match(html, /submit_success/);
  assert.equal(withTracking(html), html, "a page that already has tracking is left as it is");
});
test("the events are the names TTR OS counts, and the form event waits for Elementor's success", () => {
  assert.match(CONVERSION_SCRIPT, /a\[href\^="tel:"\]/);
  assert.doesNotMatch(CONVERSION_SCRIPT, /addEventListener\("submit"/, "a form is counted only when it was accepted, not when it was sent");
  assert.doesNotMatch(CONVERSION_SCRIPT, /—/);
});
