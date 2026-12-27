import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { checkRecaptcha, judgeRecaptcha, recaptchaSecret, recaptchaSiteKey, RECAPTCHA_ACTION, RECAPTCHA_UNANSWERED } from "../lib/recaptcha.ts";

const ok = { success: true, score: 0.9, action: RECAPTCHA_ACTION, hostname: "idealdentalsolutions.com" };

test("a ticked checkbox on the live site goes through", () =>
  assert.equal(judgeRecaptcha({ success: true, hostname: "idealdentalsolutions.com", challenge_ts: "2026-11-19T18:00:00Z" } as never), null));
test("a checkbox ticked on the Vercel preview goes through", () => assert.equal(judgeRecaptcha({ success: true, hostname: "ideal-dental-solutions.vercel.app" }), null));
test("a checkbox ticked on another site is refused", () => assert.equal(judgeRecaptcha({ success: true, hostname: "evil.example" }), "wrong_host:evil.example"));
test("a human score on the live site goes through", () => assert.equal(judgeRecaptcha(ok), null));
test("www goes through", () => assert.equal(judgeRecaptcha({ ...ok, hostname: "www.idealdentalsolutions.com" }), null));
test("exactly 0.5 goes through", () => assert.equal(judgeRecaptcha({ ...ok, score: 0.5 }), null));
test("a bot score is refused", () => assert.equal(judgeRecaptcha({ ...ok, score: 0.1 }), "low_score:0.1"));
test("a token Google rejects is refused", () => assert.equal(judgeRecaptcha({ success: false, "error-codes": ["timeout-or-duplicate"] }), "failed:timeout-or-duplicate"));
test("a token made on another site is refused", () => assert.equal(judgeRecaptcha({ ...ok, hostname: "evil.example" }), "wrong_host:evil.example"));
test("a token made for another action is refused", () => assert.equal(judgeRecaptcha({ ...ok, action: "login" }), "wrong_action:login"));

test("the site key is built in; the secret only comes from the setting", () => {
  assert.match(recaptchaSiteKey({}), /^6L/);
  assert.equal(recaptchaSecret({}), "");
});
test("settings override the built-in keys", () => {
  assert.equal(recaptchaSiteKey({ RECAPTCHA_SITE_KEY: "site-x" }), "site-x");
  assert.equal(recaptchaSecret({ RECAPTCHA_SECRET_KEY: "secret-x" }), "secret-x");
});
test("RECAPTCHA_SITE_KEY=off turns it off on the page and on the server", () => {
  assert.equal(recaptchaSiteKey({ RECAPTCHA_SITE_KEY: "off" }), "");
  assert.equal(recaptchaSecret({ RECAPTCHA_SITE_KEY: "off", RECAPTCHA_SECRET_KEY: "secret-x" }), "");
});

import { emergencyLandingHtml } from "../lib/site/landing-emergency.ts";
import { renderDocument } from "../lib/site/render.ts";
test("the appointment form shows the visible checkbox with the site key", () => {
  const field = '<div class="elementor-field-type-recaptcha elementor-field-group elementor-column elementor-col-100"> <div class="elementor-field" id="form-field-x"><div class="elementor-g-recaptcha" data-sitekey="old" data-type="v2_checkbox" data-theme="light" data-size="normal"></div></div> </div>';
  const doc = { _id: "p", _type: "page", frameTpl: field, shell: "none" };
  const html = (key?: string) => renderDocument({ kind: "page", doc, ancestors: [] }, { settings: {} }, "/appointment/", { projectId: "x", dataset: "y", recaptchaSiteKey: key });
  assert.match(html("site-key-1"), /data-sitekey="site-key-1" data-type="v2_checkbox" data-theme="light" data-size="normal"/);
  assert.doesNotMatch(html("site-key-1"), /data-size="invisible"|grecaptcha-badge/);
  assert.doesNotMatch(html(""), /recaptcha/i);
  assert.match(html(undefined), /data-sitekey="old"/);
});

test("only an answer from Google, or no tick yet, refuses a message; a check that could not run marks it", async (t) => {
  const env = { RECAPTCHA_SECRET_KEY: "secret-x" };
  const google = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, hostname: "idealdentalsolutions.com" }));
  const check = (token: string | null, unanswered = "") => checkRecaptcha(token, unanswered, null, env);
  assert.deepEqual(await check(null), { action: "refuse", reason: "missing_token" });
  assert.deepEqual(await check(null, "works"), { action: "refuse", reason: "missing_token" });
  assert.deepEqual(await check(null, "no_box"), { action: "unverified", reason: "no_box" });
  assert.deepEqual(await check(null, "no_answer"), { action: "unverified", reason: "no_answer" });
  assert.equal(await checkRecaptcha(null, "no_box", null, {}), null, "nothing to verify without a secret");
  assert.equal(google.mock.callCount(), 0);
  assert.equal(await check("token"), null);
  google.mock.mockImplementation(async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }));
  assert.deepEqual(await check("token", "no_answer"), { action: "refuse", reason: "failed:invalid-input-response" });
  google.mock.mockImplementation(async () => Response.json({ success: false, "error-codes": ["invalid-input-secret"] }));
  assert.deepEqual(await check("token"), { action: "unverified", reason: "RECAPTCHA_SECRET_KEY_is_wrong" });
  google.mock.mockImplementation(async () => new Response("{}", { status: 503 }));
  assert.deepEqual(await check("token"), { action: "unverified", reason: "google_unreachable" });
  google.mock.mockImplementation(async () => Promise.reject(new Error("offline")));
  assert.deepEqual(await check("token"), { action: "unverified", reason: "google_unreachable" });
});

/** Runs the page's script on a stand-in form. `token` is undefined while there is no box, "" until it is ticked. */
function page() {
  let now = 1_000_000;
  const on: Record<string, (e: object) => void> = {};
  const p = { token: undefined as string | undefined, field: undefined as { value: string } | undefined };
  const form = {
    closest: () => form,
    querySelector: (s: string) => (s.includes("ttr_rc") ? p.field : s.includes("g-recaptcha-response") ? (p.token === undefined ? null : { value: p.token }) : {}),
    appendChild: (i: { value: string }) => (p.field = i),
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(RECAPTCHA_UNANSWERED)![1], {
    document: { addEventListener: (k: string, f: (e: object) => void) => (on[k] = f), createElement: () => ({}) },
    Date: { now: () => now },
  });
  return Object.assign(p, {
    touch: () => on.focusin({ target: form }),
    wait: (ms: number) => (now += ms),
    press: () => (on.submit({ target: form }), p.field!.value),
  });
}

test("no box long after the first touch: the first press says so", () => {
  const p = page();
  p.wait(60_000); // reading the page first is no reason to think that the box is blocked
  p.touch();
  p.wait(9000);
  assert.equal(p.press(), "no_box");
});
test("a box that may still come, or has no tick, is asked for once; a double press is not a second one", () => {
  for (const token of [undefined, ""]) {
    const p = page();
    p.touch();
    p.token = token;
    p.wait(4000);
    assert.equal(p.press(), "");
    p.wait(400);
    assert.equal(p.press(), "");
    p.wait(2700);
    assert.equal(p.press(), "no_answer");
  }
});
test("a box that has given a token works, so only a new tick will do after that", () => {
  const p = page();
  p.touch();
  p.token = "";
  p.press();
  p.wait(20_000);
  p.token = "token";
  assert.equal(p.press(), "works");
  p.token = "";
  p.wait(20_000);
  assert.equal(p.press(), "works");
});
test("the appointment page and the landing page have the script", () => {
  const doc = { _id: "p", _type: "page", frameTpl: '<script id="elementor-recaptcha-api-js" src="x"></script>', shell: "none" };
  const html = renderDocument({ kind: "page", doc, ancestors: [] }, { settings: {} }, "/appointment/", { projectId: "x", dataset: "y", recaptchaSiteKey: "k" });
  assert.ok(html.includes(RECAPTCHA_UNANSWERED));
  assert.ok(emergencyLandingHtml("https://idealdentalsolutions.com").includes(RECAPTCHA_UNANSWERED));
});
