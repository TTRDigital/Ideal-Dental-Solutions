import "server-only";
import { prepareOsSend, readAnswer, siteKey, type Visitor } from "./ttr-os-lead.ts";

/**
 * Delivers a website form submission:
 * - GoHighLevel inbound webhook (flat JSON): GHL_WEBHOOK_URL. Only ever an environment variable (Vercel):
 *   the webhook is a secret and this repository is public (tests/lead.test.ts fails on any webhook address).
 * - RESEND_API_KEY + LEAD_EMAIL_TO (+ LEAD_EMAIL_FROM): optional email notification
 * - TTR OS (lib/ttr-os-lead.ts, TTR-4674): the lead's copy, sent when the form route passes the visitor (lead.visitor), to the
 *   tracker's site key. Signed with TTR_FORM_SECRET, it counts only when TTR OS kept the lead; the forms carry data-ttr-skip so the
 *   tracker in the browser doesn't send a second copy. A lead counts as sent when any of these kept it.
 */

export type Lead = {
  form: string;
  fields: Record<string, string>;
  page: string;
  tag?: string;
  /** The visitor, from the form route: their address, browser, landing address and referrer. With it, TTR OS gets its copy. */
  visitor?: Visitor;
};

/** Sends TTR OS its copy (one retry on a 5xx, 429 or network error). Rejects with TTR OS's reason when it didn't keep the lead. */
async function postToOs(lead: Lead, visitor: Visitor) {
  const send = prepareOsSend(lead, visitor);
  let why = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(send.url, { method: "POST", headers: send.headers, body: send.body, signal: AbortSignal.timeout(8000), cache: "no-store" });
      const a = readAnswer(res.status, send.signed ? await res.json().catch(() => null) : null, send.signed);
      if (a.kept) return;
      why = a.why;
      if (!a.retry) break;
    } catch (err) {
      why = `TTR OS unreachable (${(err as Error)?.name || "error"})`;
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error(why);
}

function clean(v: string | undefined) {
  return v?.trim().replace(/^["']|["']$/g, "").trim() || "";
}

async function post(url: string, init: RequestInit) {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), cache: "no-store" });
      if (res.ok) return;
      last = new Error(`${url} answered ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (err) {
      last = err;
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  throw last;
}

function phoneE164(raw = "") {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return raw.trim();
}

/** First field whose label matches (and does not match `not`). */
function pick(fields: Record<string, string>, re: RegExp, not?: RegExp) {
  const key = Object.keys(fields).find((k) => re.test(k) && !not?.test(k));
  return key ? fields[key] : "";
}

export async function deliverLead(lead: Lead) {
  const f = lead.fields;
  const name = pick(f, /^(full )?name$/i) || f.name || "";
  const phone = pick(f, /phone/i);
  const email = pick(f, /e-?mail/i);
  // "Email Address" is an email, not a street address.
  const address = pick(f, /address/i, /e-?mail/i);
  const zip = pick(f, /zip|postal/i);
  const service = pick(f, /service|treatment/i);
  const [first, ...rest] = name.trim().split(/\s+/);
  const tasks: Promise<void>[] = [];

  const webhook = clean(process.env.GHL_WEBHOOK_URL);
  if (!/^https?:\/\//.test(webhook)) {
    // Loud on purpose (and never the value): without it no website lead reaches GoHighLevel. The visitor is asked to call
    // (unless the email copy went out), and the lead is in this log line so it can still be entered by hand.
    console.error(
      `[lead] GHL_WEBHOOK_URL is ${webhook ? "not a URL" : "not set"}: this lead was NOT sent to GoHighLevel. Set it in Vercel (Project Settings > Environment Variables). Lead:`,
      JSON.stringify(lead),
    );
  } else {
    tasks.push(
      post(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "Website form",
          form: lead.form,
          tags: ["website-lead", ...(lead.tag ? [lead.tag] : [])],
          submitted_at: new Date().toISOString(),
          name,
          first_name: first || "",
          last_name: rest.join(" "),
          email,
          phone: phoneE164(phone),
          phone_raw: phone,
          address,
          postal_code: zip,
          service_needed: service,
          page_url: lead.page,
          fields: f,
        }),
      }),
    );
  }

  if (lead.visitor && siteKey()) tasks.push(postToOs(lead, lead.visitor));

  const resendKey = clean(process.env.RESEND_API_KEY);
  const to = clean(process.env.LEAD_EMAIL_TO);
  if (resendKey && to) {
    const rows = Object.entries(f)
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`)
      .join("");
    tasks.push(
      post("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: clean(process.env.LEAD_EMAIL_FROM) || "Ideal Dental Solutions Website <onboarding@resend.dev>",
          to: to.split(/[,;]\s*/),
          reply_to: email || undefined,
          subject: `New ${lead.form || "website"} submission${name ? ` from ${name}` : ""}`,
          html: `<p>New submission on <a href="${esc(lead.page)}">${esc(lead.page)}</a></p><table>${rows}</table>`,
        }),
      }),
    );
  }

  if (!tasks.length) {
    console.warn("[lead] No delivery configured (GHL_WEBHOOK_URL is not a URL and no RESEND_API_KEY + LEAD_EMAIL_TO). Lead:", JSON.stringify(lead));
    return false;
  }
  const results = await Promise.allSettled(tasks);
  const failed = results.filter((r) => r.status === "rejected");
  for (const r of failed) console.error("[lead] delivery failed", (r as PromiseRejectedResult).reason);
  return failed.length < results.length;
}

function esc(s: string) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
