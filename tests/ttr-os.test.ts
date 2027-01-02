/**
 * The form's signed copy for TTR OS, sent first (TTR-5054), and what happens after its answer.
 *   npm test
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test, afterEach } from "node:test";
import { goesOn, sendToTtrOs, ttrOsBody, ttrOsSettings, ttrOsSignature } from "../lib/ttr-os.ts";
import { deliverLead } from "../lib/lead.ts";
import { TTR_SITE_ID } from "../lib/site/tracking.ts";

const fields = { "Full Name": "Pat Patient", "Email Address": "pat@example.test", "Phone Number": "(703) 555-0100", "Preferred Callback Time": "Morning", Comments: "A cracked tooth, can I come in this week?" };
const lead = { form: "Appointment", name: "Pat Patient", email: "pat@example.test", phone: "(703) 555-0100", message: fields.Comments, fields, page: "https://idealdentalsolutions.com/appointment/?utm_source=google", ip: "203.0.113.9" };

test("settings: the public site key is built in (TTR_SITE_KEY overrides it); the form secret is required", () => {
  assert.deepEqual(ttrOsSettings({}).missing, ["TTR_FORM_SECRET"]);
  assert.equal(ttrOsSettings({ TTR_FORM_SECRET: "s" }).settings?.key, TTR_SITE_ID);
  assert.equal(ttrOsSettings({ TTR_FORM_SECRET: "s", TTR_SITE_KEY: "other" }).settings?.key, "other");
  assert.equal(ttrOsSettings({ TTR_FORM_SECRET: "s" }).settings?.url, "https://portal.ttrdigitalmarketing.com");
});

test("the body carries the site key, the page, every field and the visitor's address; the signature is HMAC-SHA256 hex of it", () => {
  const body = ttrOsBody({ ...lead, test: true }, "KEY", 1_700_000_000_000), p = new URLSearchParams(body);
  assert.deepEqual([p.get("k"), p.get("p"), p.get("f_name"), p.get("f_email"), p.get("f_message"), p.get("f_preferred_callback_time")], ["KEY", "/appointment/", "Pat Patient", "pat@example.test", fields.Comments, "Morning"]);
  assert.deepEqual([p.get("f_test"), p.get("ttr_bot"), p.get("ttr_ip"), p.get("ttr_ts")], ["1", "unknown", "203.0.113.9", "1700000000000"]);
  assert.equal(p.getAll("f_name").length, 1, "the name field is not sent twice");
  assert.equal(ttrOsSignature(body, "secret"), createHmac("sha256", "secret").update(body).digest("hex"));
});

test("only a lead goes on; a pitch and a bot stop; when TTR OS can't say, the message goes on", () => {
  assert.equal(goesOn({ result: "lead", reason: "", status: 200 }), true);
  assert.equal(goesOn({ result: "not_customer", reason: "", status: 200 }), false);
  for (const r of ["honeypot", "too_fast", "botid"]) assert.equal(goesOn({ result: "refused", reason: r, status: 200 }), false, r);
  assert.equal(goesOn({ result: "refused", reason: "rate_limit", status: 200 }), true, "a busy visitor is not a bot");
  assert.equal(goesOn({ result: "unknown", reason: "signature", status: 401 }), true, "a wrong secret never loses a lead");
  assert.equal(goesOn(null), true, "not connected: as before");
});

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; delete process.env.TTR_FORM_SECRET; delete process.env.GHL_WEBHOOK_URL; delete process.env.RESEND_API_KEY; delete process.env.LEAD_EMAIL_TO; });
/** A fake network: TTR OS answers `ttr`; the email answers ok. GHL_WEBHOOK_URL is still set, to prove it is never called (TTR-4581). Returns the hosts called, in order. */
function network(ttr: { status: number; json?: unknown } | "down") {
  const calls: string[] = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const u = new URL(String(url)); calls.push(u.host + u.pathname);
    if (u.pathname === "/api/site/form") {
      if (ttr === "down") throw Object.assign(new Error("down"), { name: "TypeError" });
      assert.match(String((init?.headers as Record<string, string>)["x-ttr-signature"]), /^[0-9a-f]{64}$/);
      return new Response(JSON.stringify(ttr.json ?? {}), { status: ttr.status, headers: { "content-type": "application/json" } });
    }
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
  process.env.TTR_FORM_SECRET = "test-secret"; process.env.GHL_WEBHOOK_URL = "https://crm.example.test/in"; process.env.RESEND_API_KEY = "re_test"; process.env.LEAD_EMAIL_TO = "office@example.test";
  return calls;
}
const send = (f = fields) => deliverLead({ form: "Appointment", fields: f, page: lead.page, ip: lead.ip });

test("a lead TTR OS keeps goes to the email copy after TTR OS, never to GoHighLevel (TTR-4581)", async () => {
  const calls = network({ status: 200, json: { ok: true, outcome: "lead" } });
  assert.equal(await send(), true);
  assert.deepEqual(calls, ["portal.ttrdigitalmarketing.com/api/site/form", "api.resend.com/emails"]);
  delete process.env.RESEND_API_KEY; delete process.env.LEAD_EMAIL_TO;
  const only = network({ status: 200, json: { ok: true, outcome: "lead" } });
  delete process.env.RESEND_API_KEY; delete process.env.LEAD_EMAIL_TO;
  assert.equal(await send(), true, "kept by TTR OS is delivered, with no email copy set");
  assert.deepEqual(only, ["portal.ttrdigitalmarketing.com/api/site/form"]);
});

test("a pitch TTR OS files under Not a customer, and a bot it refuses, reach neither GoHighLevel nor the email", async () => {
  let calls = network({ status: 200, json: { ok: true, outcome: "not_customer" } });
  assert.equal(await send(), true, "the visitor sees the normal thank-you");
  assert.deepEqual(calls, ["portal.ttrdigitalmarketing.com/api/site/form"]);
  calls = network({ status: 200, json: { ok: false, outcome: "refused", reason: "too_fast" } });
  assert.equal(await send(), true);
  assert.deepEqual(calls, ["portal.ttrdigitalmarketing.com/api/site/form"]);
});

test("TTR OS down or refusing the signature: the email copy goes when it is set; without it the form says to call; never GoHighLevel (TTR-4581)", async () => {
  let calls = network("down");
  assert.equal(await send(), true);
  assert.deepEqual(calls.filter((c) => !c.endsWith("/api/site/form")), ["api.resend.com/emails"]);
  calls = network({ status: 401, json: { ok: false, outcome: "refused", reason: "signature" } });
  assert.equal(await send(), true);
  assert.deepEqual(calls, ["portal.ttrdigitalmarketing.com/api/site/form", "api.resend.com/emails"]);
  calls = network("down");
  delete process.env.RESEND_API_KEY; delete process.env.LEAD_EMAIL_TO;
  assert.equal(await send(), false, "not kept and no email copy: the visitor is asked to call");
  assert.ok(!calls.some((c) => c.startsWith("crm.example.test")));
});

test("a marked test (\"[TEST]\" from an agency address) goes to TTR OS only, filed as a test: never to GoHighLevel or the practice's email", async () => {
  const calls = network({ status: 200, json: { ok: true, outcome: "lead" } });
  let sent = "";
  const inner = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => { if (String(url).endsWith("/api/site/form")) sent = String(init?.body); return inner(url, init); }) as typeof fetch;
  assert.equal(await send({ ...fields, "Email Address": "tester@ttrdigitalmarketing.com", Comments: "[TEST] form guard check" }), true);
  assert.deepEqual(calls, ["portal.ttrdigitalmarketing.com/api/site/form"]);
  assert.equal(new URLSearchParams(sent).get("f_test"), "1");
  const notOurs = network({ status: 200, json: { ok: true, outcome: "lead" } });
  await send({ ...fields, Comments: "[TEST] from someone else" });
  assert.ok(notOurs.includes("api.resend.com/emails") && !notOurs.includes("crm.example.test/in"), "[TEST] from another address is a normal message (the email copy, never GoHighLevel)");
});

test("the answer's words are kept short and safe for the log", async () => {
  const a = await sendToTtrOs(lead, { url: "https://portal.example.test", key: "K", secret: "S" }, (async () => new Response(JSON.stringify({ ok: false, outcome: "refused", reason: "Pat <pat@example.test>" }), { status: 200 })) as typeof fetch);
  assert.deepEqual(a, { result: "refused", reason: "", status: 200 });
});

test("where the visit came from (TTR-6106): r is the first referrer, u the landing address, and its codes go as f_<code>", () => {
  const p = new URLSearchParams(ttrOsBody({ ...lead, page: "https://idealdentalsolutions.com/appointment/", referrer: "https://www.google.com/",
    landing: "https://idealdentalsolutions.com/porcelain-veneers-mclean-va-custom-smile/?utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb1&other=x" }, "KEY", 1));
  assert.deepEqual([p.get("p"), p.get("r"), p.get("u")], ["/appointment/", "https://www.google.com/", "https://idealdentalsolutions.com/porcelain-veneers-mclean-va-custom-smile/?utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb1&other=x"]);
  assert.deepEqual([p.get("f_utm_source"), p.get("f_utm_medium"), p.get("f_utm_campaign"), p.get("f_gclid"), p.get("f_fbclid"), p.get("f_other")], ["google", "cpc", null, "abc", "fb1", null]);
  const odd = new URLSearchParams(ttrOsBody({ ...lead, referrer: "javascript:alert(1)", landing: "not a url" }, "KEY", 1));
  assert.deepEqual([odd.get("r"), odd.get("u"), odd.get("f_utm_source")], ["", lead.page, "google"], "the hidden inputs are the visitor's to change: only a web address is kept, else the page as before");
});
