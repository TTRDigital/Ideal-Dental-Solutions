import "server-only";
import { goesOn, sendToTtrOs, ttrOsSettings, type TtrOsAnswer } from "./ttr-os.ts";

/**
 * Delivers a website form submission (TTR-4581: every lead in TTR OS, no GoHighLevel copy):
 * - TTR OS (lib/ttr-os.ts): the signed copy goes to TTR OS's form guard (TTR-5054). It keeps a real lead (and alerts the practice through its
 *   lead alerts), files a pitch or scam under "Not a customer" and refuses a bot. Delivered means TTR OS kept it.
 * - RESEND_API_KEY + LEAD_EMAIL_TO (+ LEAD_EMAIL_FROM): an optional email copy of a real lead, as before.
 * Nothing goes to GoHighLevel any more (GHL_WEBHOOK_URL is no longer read). When TTR OS can't say (down, slow, a setting missing) and there is no
 * email copy, the visitor is asked to call and the lead is in the server log, so it can still be entered by hand.
 * A test (a message starting "[TEST]" from an agency address, LEAD_TEST_DOMAINS, default ttrdigitalmarketing.com) goes to TTR OS only, filed there
 * as a test: never to the practice's email.
 */

export type Lead = {
  form: string;
  fields: Record<string, string>;
  page: string;
  /** Where the visit came from (TTR-6106; lib/ttr-os.ts). */
  referrer?: string;
  landing?: string;
  tag?: string;
  /** The visitor's address and browser, for TTR OS's limits (never stored by the site). */
  ip?: string;
  userAgent?: string;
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
  const message = pick(f, /message|comment|question|note|how can we/i);

  // TTR OS first (TTR-5054).
  const testDomains = (clean(process.env.LEAD_TEST_DOMAINS) || "ttrdigitalmarketing.com").toLowerCase().split(/[,\s]+/).filter(Boolean);
  const test = /^\s*\[TEST\]/i.test(message) && testDomains.includes(email.toLowerCase().split("@")[1] || "");
  const ttr = ttrOsSettings();
  let answer: TtrOsAnswer | null = null;
  if (ttr.settings) {
    answer = await sendToTtrOs({ form: lead.form, name, email, phone, message, fields: f, page: lead.page, referrer: lead.referrer, landing: lead.landing, test, ip: lead.ip, userAgent: lead.userAgent }, ttr.settings);
    if (answer.result === "unknown") console.error(`[lead] TTR OS did not say what it did (${answer.status ?? "no answer"}${answer.reason ? `, ${answer.reason}` : ""}): sending on to GoHighLevel and the email.`);
  } else console.log(`[lead] TTR OS not connected (${ttr.missing.join(", ")} missing in the environment): sending on as before.`);
  if (test) {
    console.log(`[lead] test message: TTR OS ${answer?.result ?? "not connected"}; not sent to GoHighLevel or the practice's email.`);
    return answer?.result === "lead" || answer?.result === "not_customer";
  }
  if (!goesOn(answer)) {
    // The visitor sees the normal thank-you (a bot learns nothing); TTR OS has the message in its "Not a customer" folder or its refusal count.
    console.log(`[lead] TTR OS ${answer!.result === "not_customer" ? "filed it under Not a customer" : `refused it (${answer!.reason})`}: not sent to GoHighLevel or the email.`);
    return true;
  }
  // TTR OS kept it, or couldn't say: no GoHighLevel copy either way (TTR-4581). When it couldn't say, the lead is in this log line for entering by hand.
  const kept = answer?.result === "lead";
  if (!kept) console.error(`[lead] TTR OS did not keep this lead (${answer ? `${answer.result}${answer.status ? ` ${answer.status}` : ""}` : "not connected"}): nothing goes to GoHighLevel any more. Lead:`, JSON.stringify(lead));
  const tasks: Promise<void>[] = [];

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

  if (!tasks.length) return kept;   // not kept and no email copy: the form asks the visitor to call
  const results = await Promise.allSettled(tasks);
  const failed = results.filter((r) => r.status === "rejected");
  for (const r of failed) console.error("[lead] email copy failed", (r as PromiseRejectedResult).reason);
  return kept || failed.length < results.length;
}

function esc(s: string) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
