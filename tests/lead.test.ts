/**
 * Website form leads (lib/lead.ts) and the rule that no webhook address is ever committed.
 *   npm test
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deliverLead } from "../lib/lead.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SELF = relative(ROOT, fileURLToPath(import.meta.url));

/** Webhook addresses that must only ever live in environment variables (Vercel, GitHub secrets). */
const WEBHOOKS: [string, RegExp][] = [
  ["GoHighLevel webhook host", /hooks\.leadconnectorhq\.com/i],
  ["GoHighLevel inbound webhook", /leadconnectorhq\.com\/hooks\//i],
  ["GoHighLevel inbound webhook (old domain)", /(msgsndr|gohighlevel|highlevel)\.com\/hooks\//i],
  ["GoHighLevel webhook trigger path", /\/webhook-trigger\//i],
  ["Zapier webhook", /hooks\.zapier\.com/i],
  ["Make webhook", /hook\.[a-z0-9]+\.make\.com/i],
  ["Slack webhook", /hooks\.slack\.com\/(services|workflows)\//i],
  ["Discord webhook", /discord(app)?\.com\/api\/webhooks\//i],
];

/** Every file that is committed or could be committed (git's view), else a walk of the tree. */
function sourceFiles(): string[] {
  try {
    const out = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
    return out.split("\0").filter(Boolean);
  } catch {
    const skip = new Set(["node_modules", ".next", ".git", "out", ".vercel"]);
    const walk = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
        skip.has(e.name) ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    return walk("");
  }
}

test("no webhook address appears anywhere in the source tree", () => {
  const files = sourceFiles();
  assert.ok(files.length > 100, `only ${files.length} files found under ${ROOT}`);
  const found: string[] = [];
  for (const file of files) {
    if (file === SELF) continue;
    let text: string;
    try {
      if (!statSync(join(ROOT, file)).isFile()) continue;
      text = readFileSync(join(ROOT, file), "latin1");
    } catch {
      continue; // deleted but not yet committed
    }
    for (const [what, re] of WEBHOOKS) {
      const m = re.exec(text);
      // Name the file and line, never the address itself.
      if (m) found.push(`${file}:${text.slice(0, m.index).split("\n").length} (${what})`);
    }
  }
  assert.deepEqual(found, [], `Webhook addresses are secrets: move them to an environment variable.\n${found.join("\n")}`);
});

type Call = { url: string; init: RequestInit };

async function withEnv(env: Record<string, string | undefined>, fn: (calls: Call[], errors: unknown[][]) => Promise<void>) {
  const keys = ["GHL_WEBHOOK_URL", "RESEND_API_KEY", "LEAD_EMAIL_TO", "LEAD_EMAIL_FROM"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const realFetch = globalThis.fetch;
  const realError = console.error;
  const realWarn = console.warn;
  const calls: Call[] = [];
  const errors: unknown[][] = [];
  for (const k of keys) delete process.env[k];
  Object.assign(process.env, Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined)));
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response('{"status":"Success"}', { status: 200 });
  }) as typeof fetch;
  console.error = (...a: unknown[]) => void errors.push(a);
  console.warn = (...a: unknown[]) => void errors.push(a);
  try {
    await fn(calls, errors);
  } finally {
    globalThis.fetch = realFetch;
    console.error = realError;
    console.warn = realWarn;
    for (const k of keys) if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
}

const LEAD = {
  form: "Contact Us",
  page: "https://idealdentalsolutions.com/contact-us/",
  tag: "contact-page",
  fields: { Name: "Pat Q Example", Phone: "(703) 555-0147", "Email Address": "pat@example.com", Address: "12 Test St", "Which treatment are you interested in?": "Cleaning" },
};

test("with GHL_WEBHOOK_URL set, the lead goes there with the same fields as before", async () => {
  await withEnv({ GHL_WEBHOOK_URL: ' "http://127.0.0.1:9/mock-hook" ' }, async (calls, errors) => {
    assert.equal(await deliverLead(LEAD), true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "http://127.0.0.1:9/mock-hook");
    assert.equal(calls[0].init.method, "POST");
    assert.deepEqual(calls[0].init.headers, { "Content-Type": "application/json" });
    const body = JSON.parse(String(calls[0].init.body));
    assert.match(body.submitted_at, /^\d{4}-\d\d-\d\dT/);
    delete body.submitted_at;
    assert.deepEqual(body, {
      source: "Website form",
      form: "Contact Us",
      tags: ["website-lead", "contact-page"],
      name: "Pat Q Example",
      first_name: "Pat",
      last_name: "Q Example",
      email: "pat@example.com",
      phone: "+17035550147",
      phone_raw: "(703) 555-0147",
      address: "12 Test St",
      postal_code: "",
      service_needed: "Cleaning",
      page_url: "https://idealdentalsolutions.com/contact-us/",
      fields: LEAD.fields,
    });
    assert.deepEqual(errors, []);
  });
});

test("without GHL_WEBHOOK_URL nothing is posted anywhere, a clear server error is logged and the form says to call", async () => {
  await withEnv({}, async (calls, errors) => {
    assert.equal(await deliverLead(LEAD), false); // the form route then answers "Please call us at ..."
    assert.deepEqual(calls, []);
    const logged = errors.map((a) => a.map(String).join(" ")).join("\n");
    assert.match(logged, /GHL_WEBHOOK_URL is not set/);
    assert.match(logged, /pat@example\.com/); // the lead itself is in the log, so it can still be entered by hand
  });
});

test("without GHL_WEBHOOK_URL the email copy still goes out when Resend is set", async () => {
  await withEnv({ RESEND_API_KEY: "re_test", LEAD_EMAIL_TO: "a@example.com" }, async (calls, errors) => {
    assert.equal(await deliverLead(LEAD), true);
    assert.deepEqual(calls.map((c) => c.url), ["https://api.resend.com/emails"]);
    assert.match(errors.map((a) => a.map(String).join(" ")).join("\n"), /GHL_WEBHOOK_URL is not set/);
  });
});

test("a lead from the Google Ads landing page carries the ad tags and its click id and campaign tags", async () => {
  await withEnv({ GHL_WEBHOOK_URL: "http://127.0.0.1:9/mock-hook" }, async (calls, errors) => {
    const lead = {
      form: "Appointment",
      page: "https://idealdentalsolutions.com/emergency-dentist-mclean-va-tooth-pain-broken-tooth/?gclid=abc123&utm_source=google&utm_medium=cpc",
      tag: "appointment-page",
      fields: { "Full Name": "Pat Example", "Phone Number": "7035550147", gclid: "abc123", utm_source: "google", utm_medium: "cpc", utm_campaign: "Emergency" },
    };
    assert.equal(await deliverLead(lead), true);
    const body = JSON.parse(String(calls[0].init.body));
    assert.deepEqual(body.tags, ["website-lead", "appointment-page", "google-ads", "ads-landing-page"]);
    assert.equal(body.gclid, "abc123");
    assert.equal(body.utm_source, "google");
    assert.equal(body.utm_medium, "cpc");
    assert.equal(body.utm_campaign, "Emergency");
    assert.equal(body.utm_term, undefined);
    assert.deepEqual(errors, []);
  });
});

test("a landing page lead without a click id is tagged as from the landing page only; a click id in the page address alone still counts", async () => {
  await withEnv({ GHL_WEBHOOK_URL: "http://127.0.0.1:9/mock-hook" }, async (calls) => {
    await deliverLead({ form: "Appointment", page: "https://idealdentalsolutions.com/emergency-dentist-mclean-va-tooth-pain-broken-tooth/", fields: { "Full Name": "Pat Example" } });
    await deliverLead({ form: "Appointment", page: "https://idealdentalsolutions.com/appointment/?gbraid=xyz", fields: { "Full Name": "Pat Example" } });
    await deliverLead({ form: "Appointment", page: "not a url", fields: { "Full Name": "Pat Example" } });
    const [a, b, c] = calls.map((x) => JSON.parse(String(x.init.body)));
    assert.deepEqual(a.tags, ["website-lead", "ads-landing-page"]);
    assert.deepEqual(b.tags, ["website-lead", "google-ads"]);
    assert.equal(b.gbraid, "xyz");
    assert.deepEqual(c.tags, ["website-lead"]);
  });
});
