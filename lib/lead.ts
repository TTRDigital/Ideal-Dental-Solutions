import "server-only";

/**
 * Delivers a website form submission:
 * - GoHighLevel inbound webhook (flat JSON): GHL_WEBHOOK_URL. Only ever an environment variable (Vercel):
 *   the webhook is a secret and this repository is public (tests/lead.test.ts fails on any webhook address).
 * - RESEND_API_KEY + LEAD_EMAIL_TO (+ LEAD_EMAIL_FROM): optional email notification
 */

export type Lead = {
  form: string;
  fields: Record<string, string>;
  page: string;
  tag?: string;
};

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

/** Ad click ids and campaign tags kept with a lead (the Google Ads landing page adds them to its form as hidden fields). */
const ATTRIBUTION = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term"] as const;

/** The Google Ads landing page (app/emergency-dentist-mclean-va-tooth-pain-broken-tooth). */
export const ADS_LANDING_PATH = "/emergency-dentist-mclean-va-tooth-pain-broken-tooth/";

/** Click ids and campaign tags of a lead: the form's own fields first, else the address of the page it was sent from. */
export function attribution(lead: Lead): Record<string, string> {
  let query: URLSearchParams | null = null;
  try {
    query = new URL(lead.page).searchParams;
  } catch {}
  const out: Record<string, string> = {};
  for (const k of ATTRIBUTION) {
    const v = (lead.fields[k] || query?.get(k) || "").trim().slice(0, 200);
    if (v) out[k] = v;
  }
  return out;
}

/**
 * Extra GoHighLevel tags, so ad leads can be told apart from other website leads: "google-ads" when the lead
 * carries a Google click id (or Google cpc campaign tags), "ads-landing-page" when it came from the landing page.
 */
export function adTags(lead: Lead, a = attribution(lead)): string[] {
  const tags: string[] = [];
  const paid = Boolean(a.gclid || a.gbraid || a.wbraid) || (/^google$/i.test(a.utm_source || "") && /^(cpc|ppc|paid)/i.test(a.utm_medium || ""));
  if (paid) tags.push("google-ads");
  try {
    if (new URL(lead.page).pathname.replace(/\/?$/, "/") === ADS_LANDING_PATH) tags.push("ads-landing-page");
  } catch {}
  return tags;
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
  const attr = attribution(lead);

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
          tags: ["website-lead", ...(lead.tag ? [lead.tag] : []), ...adTags(lead, attr)],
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
          ...attr,
          fields: f,
        }),
      }),
    );
  }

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
