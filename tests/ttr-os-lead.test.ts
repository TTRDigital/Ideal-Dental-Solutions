// TTR-4674: the server's signed copy of a lead for TTR OS (lib/ttr-os-lead.ts, lib/lead.ts) and the forms' tracker skip.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { osFields, prepareOsSend, readAnswer, signedBody, siteKey, DEFAULT_SITE_KEY, MAX_BODY } from "../lib/ttr-os-lead.ts";
import { deliverLead } from "../lib/lead.ts";
import { withFormGuard } from "../lib/site/form-guard-html.ts";
import { TTR_SITE_ID } from "../lib/site/tracking.ts";

const LEAD = {
  form: "Contact Us", page: "https://idealdentalsolutions.com/contact-us/",
  fields: { Name: "Pat Q Example", Phone: "(703) 555-0147", "Email Address": "pat@example.com", Honeypot: "", Comments: "Cleaning please" },
};
const VISITOR = { ip: "203.0.113.7", userAgent: "UA", landing: "https://idealdentalsolutions.com/?gclid=abc", referrer: "https://www.google.com/" };

test("the site key is the tracker's, and \"off\" turns the copy off", () => {
  assert.equal(DEFAULT_SITE_KEY, TTR_SITE_ID);
  assert.equal(siteKey({}), TTR_SITE_ID);
  assert.equal(siteKey({ NEXT_PUBLIC_TTR_SITE_KEY: "off" }), "");
});

test("the fields: page, landing address, referrer and the form's labels; no honeypot", () => {
  const f = osFields({ ...LEAD, fields: { ...LEAD.fields, Honeypot: "bot" } }, "K", VISITOR);
  assert.equal(f.get("k"), "K"); assert.equal(f.get("p"), "/contact-us/"); assert.equal(f.get("u"), VISITOR.landing); assert.equal(f.get("r"), VISITOR.referrer);
  assert.equal(f.get("f_Email Address"), "pat@example.com"); assert.equal(f.get("f_form"), "Contact Us"); assert.equal(f.get("f_Honeypot"), null);
  assert.equal(osFields(LEAD, "K", { ip: "", userAgent: "" }).get("u"), LEAD.page); // no landing address: the page
});

test("signed body and signature, as TTR OS checks them", () => {
  const s = prepareOsSend(LEAD, VISITOR, { TTR_FORM_SECRET: "s3cret" }, 42);
  assert.equal(s.signed, true);
  assert.equal(s.headers["x-ttr-signature"], createHmac("sha256", "s3cret").update(s.body, "utf8").digest("hex"));
  const b = new URLSearchParams(s.body);
  assert.equal(b.get("ttr_bot"), "unknown"); assert.equal(b.get("ttr_ip"), "203.0.113.7"); assert.equal(b.get("ttr_ts"), "42");
  assert.ok(signedBody(new URLSearchParams(Object.fromEntries([..."abcdefgh"].map((c) => [`f_${c}`, "日".repeat(2000)]))), "", 1).length <= MAX_BODY - 1000);
  const u = prepareOsSend(LEAD, VISITOR, {});
  assert.equal(u.signed, false); assert.equal(u.headers["x-ttr-signature"], undefined); assert.equal(new URLSearchParams(u.body).get("ttr_bot"), null);
});

test("signed: only 200 with ok=true is kept; unsigned: any 2xx", () => {
  assert.equal(readAnswer(200, { ok: true, outcome: "not_customer" }, true).kept, true);
  assert.equal(readAnswer(204, null, true).kept, false);
  assert.match(readAnswer(403, { ok: false, outcome: "refused", reason: "bad_signature" }, true).why, /reason bad_signature/);
  assert.equal(readAnswer(204, null, false).kept, true);
});

async function withFetch(answer: () => Response, env: Record<string, string>, fn: (calls: { url: string; init: RequestInit }[]) => Promise<void>) {
  const real = globalThis.fetch, keys = ["GHL_WEBHOOK_URL", "RESEND_API_KEY", "LEAD_EMAIL_TO", "TTR_FORM_SECRET", "NEXT_PUBLIC_TTR_SITE_KEY"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]])), realErr = console.error, realWarn = console.warn;
  const calls: { url: string; init: RequestInit }[] = [];
  for (const k of keys) delete process.env[k];
  Object.assign(process.env, env);
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url: String(url), init }); return answer(); }) as typeof fetch;
  console.error = () => {}; console.warn = () => {};
  try { await fn(calls); } finally {
    globalThis.fetch = real; console.error = realErr; console.warn = realWarn;
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
}

test("deliverLead with the visitor: TTR OS gets its signed copy, and only a kept lead counts", async () => {
  await withFetch(() => Response.json({ ok: true, outcome: "lead" }), { TTR_FORM_SECRET: "s" }, async (calls) => {
    assert.equal(await deliverLead({ ...LEAD, visitor: VISITOR }), true);
    assert.deepEqual(calls.map((c) => c.url), ["https://portal.ttrdigitalmarketing.com/api/site/form"]);
    assert.ok((calls[0].init.headers as Record<string, string>)["x-ttr-signature"]);
  });
  await withFetch(() => Response.json({ ok: false, outcome: "refused", reason: "rate_limit" }), { TTR_FORM_SECRET: "s" }, async () => {
    assert.equal(await deliverLead({ ...LEAD, visitor: VISITOR }), false); // nothing else took it: the form says to call
  });
  await withFetch(() => Response.json({ ok: false, outcome: "refused" }), { TTR_FORM_SECRET: "s", GHL_WEBHOOK_URL: "http://127.0.0.1:9/hook" }, async (calls) => {
    assert.equal(await deliverLead({ ...LEAD, visitor: VISITOR }), true); // GoHighLevel took it (the mock answers every call)
    assert.equal(calls.length, 2);
  });
});

test("deliverLead without the visitor sends no TTR OS copy (as before)", async () => {
  await withFetch(() => Response.json({ ok: true }), { GHL_WEBHOOK_URL: "http://127.0.0.1:9/hook" }, async (calls) => {
    assert.equal(await deliverLead(LEAD), true);
    assert.deepEqual(calls.map((c) => c.url), ["http://127.0.0.1:9/hook"]);
  });
});

test("every Elementor form skips the tracker and carries the visit's landing address and referrer", () => {
  const out = withFormGuard('<body><form class="elementor-form" method="post" name="Contact"><input name="form_fields[name]"></form></body>');
  assert.match(out, /<form class="elementor-form" method="post" name="Contact" data-ttr-skip="">/);
  assert.match(out, /name="ttr_u"/); assert.match(out, /name="ttr_r"/); assert.match(out, /ids_u/);
});

test("the emergency landing page's own form skips the tracker and fills ttr_u and ttr_r", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../lib/site/landing-emergency.ts", import.meta.url), "utf8");
  assert.match(src, /<form id="lp-form" data-ttr-skip="">/);
  assert.match(src, /name="ttr_u"/); assert.match(src, /\[name=ttr_r\]"\)\.value=/);
});
