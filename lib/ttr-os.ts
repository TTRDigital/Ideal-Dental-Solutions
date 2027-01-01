import { createHmac } from "node:crypto";
import { TTR_SITE_ID } from "./site/tracking.ts";

/**
 * The website's copy of a form message for TTR OS (POST /api/site/form; the signed contract, TTR-4129), sent FIRST
 * (TTR-5054: every client form goes through the TTR OS guard before any email or CRM). The body is signed with the
 * client's form secret (TTR_FORM_SECRET, server only, in Vercel), so TTR OS answers what it did:
 * JSON { ok, outcome: "lead" | "not_customer" | "refused" | "error", reason }.
 *
 * The site key is public (it ships in the tracker tag, lib/site/tracking.ts); TTR_SITE_KEY overrides it.
 * This site checks its own token, honeypot and reCAPTCHA before this; it runs no BotID, so ttr_bot is "unknown"
 * (TTR OS keeps it, tags it unverified and screens it as usual).
 */

type Env = Record<string, string | undefined>;

export const TTR_OS_URL = "https://portal.ttrdigitalmarketing.com";
const ORIGIN = "https://idealdentalsolutions.com";

const clean = (v: string | undefined) => v?.trim().replace(/^["']|["']$/g, "").trim() || "";

/** Both settings, or null with the name of what is missing. */
export function ttrOsSettings(env: Env = process.env): { settings: { url: string; key: string; secret: string } | null; missing: string[] } {
  const key = clean(env.TTR_SITE_KEY) || TTR_SITE_ID;
  const secret = clean(env.TTR_FORM_SECRET);
  return { settings: secret ? { url: (clean(env.TTR_OS_URL) || TTR_OS_URL).replace(/\/$/, ""), key, secret } : null, missing: secret ? [] : ["TTR_FORM_SECRET"] };
}

export type TtrOsLead = {
  form: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  /** Every field as the visitor filled it, by label. */
  fields: Record<string, string>;
  page: string;
  /** Where the visit came from (TTR-6106): its first referrer and landing address (with any campaign codes), from the form's ttr_r and
   *  ttr_u (lib/site/form-guard-html.ts). TTR OS works out the source from them; the codes also go as f_utm_*, f_gclid and f_fbclid. */
  referrer?: string;
  landing?: string;
  /** TTR OS files it as a test and alerts nobody. */
  test?: boolean;
  ip?: string;
  userAgent?: string;
};

/** TTR OS keeps 2,000 characters of a field and reads the first 60,000 of the body. */
const MAX_FIELD = 2000;
const cut = (s: string, n = MAX_FIELD) => (s.length > n ? s.slice(0, n) : s);
/** A field label as a form key: "Preferred Time" -> "preferred_time". */
const keyOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "field";

/** The campaign codes TTR OS reads from a form (f_<code>), the same list as the tracker's. */
export const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;

/** A web address, or "" (the form's hidden inputs are the visitor's to change). */
const webAddress = (v: string | undefined) => {
  try {
    const u = new URL(String(v || "").trim());
    return /^https?:$/.test(u.protocol) ? u.href.slice(0, 1000) : "";
  } catch {
    return "";
  }
};

/** The exact text to send and sign. */
export function ttrOsBody(lead: TtrOsLead, key: string, now = Date.now()): string {
  let path = "/";
  try {
    path = new URL(lead.page).pathname;
  } catch {}
  const extra: Record<string, string> = {};
  for (const [label, value] of Object.entries(lead.fields)) {
    const k = `f_${keyOf(label)}`;
    if (["f_name", "f_email", "f_phone", "f_message", "f_form", "f_test"].includes(k) || extra[k] !== undefined) continue;
    if (Object.keys(extra).length >= 20) break;
    extra[k] = cut(String(value));
  }
  const landing = webAddress(lead.landing) || lead.page.slice(0, 1000);
  const codes: Record<string, string> = {};
  try {
    const q = new URL(landing).searchParams;
    for (const k of ATTRIBUTION_KEYS) {
      const v = (q.get(k) || "").trim();
      if (v) codes[`f_${k}`] = v.slice(0, 300);
    }
  } catch {}
  return new URLSearchParams({
    k: key,
    p: path.slice(0, 300),
    r: webAddress(lead.referrer),
    u: landing,
    f_form: lead.form.slice(0, 100),
    f_name: lead.name.slice(0, 200),
    f_email: lead.email.slice(0, 254),
    f_phone: lead.phone.slice(0, 100),
    f_message: cut(lead.message),
    ...extra,
    ...codes,
    ...(lead.test ? { f_test: "1" } : {}),
    ttr_bot: "unknown",
    // The visitor's address, so TTR OS's limits count the visitor and not this server.
    ttr_ip: (lead.ip || "").slice(0, 64),
    // TTR OS refuses a message signed more than 5 minutes ago.
    ttr_ts: String(now),
  }).toString();
}

/** x-ttr-signature: lowercase hex HMAC-SHA256 of the body, keyed with the form secret. */
export const ttrOsSignature = (body: string, secret: string) => createHmac("sha256", secret).update(body, "utf8").digest("hex");

/** TTR OS's own short words only: an answer must never carry a visitor's details into the log. */
const word = (v: unknown) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/i.test(v) ? v : "");

/** What TTR OS did: kept as a lead, filed as not a customer (a pitch or scam), refused (with its reason), or not known (down, slow, misconfigured). */
export type TtrOsAnswer = { result: "lead" | "not_customer" | "refused" | "unknown"; reason: string; status: number | null };

/** Hands the message to TTR OS, with one more try when it is busy or down. Never throws. */
export async function sendToTtrOs(lead: TtrOsLead, s: { url: string; key: string; secret: string }, fetchFn: typeof fetch = fetch): Promise<TtrOsAnswer> {
  let last: TtrOsAnswer = { result: "unknown", reason: "not sent", status: null };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 600));
    const body = ttrOsBody(lead, s.key);
    try {
      const res = await fetchFn(`${s.url}/api/site/form`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": lead.userAgent || "Mozilla/5.0 (idealdentalsolutions.com form)",
          ...(lead.ip ? { "X-Forwarded-For": lead.ip } : {}),
          Origin: ORIGIN,
          "x-ttr-signature": ttrOsSignature(body, s.secret),
        },
        body,
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      const a = ((await res.json().catch(() => null)) || {}) as { ok?: unknown; outcome?: unknown; reason?: unknown };
      const outcome = word(a.outcome), reason = word(a.reason);
      if (res.status === 200 && a.ok === true) return { result: outcome === "not_customer" ? "not_customer" : "lead", reason, status: 200 };
      if (res.status === 200 && outcome === "refused") return { result: "refused", reason, status: 200 };
      last = { result: "unknown", reason: [outcome, reason].filter(Boolean).join(", ") || "no answer", status: res.status };
      if (res.status !== 429 && res.status < 500) break;
    } catch (err) {
      const name = word((err as Error)?.name) || "error";
      last = { result: "unknown", reason: name === "TimeoutError" ? "did not answer in time" : `could not be reached (${name})`, status: null };
      if (name === "TimeoutError") break;
    }
  }
  return last;
}

/** Refusals that mean a bot (TTR OS's guard): the message is dropped. Any other refusal (a rate limit, a stale signature) is not proof of a bot. */
export const BOT_REFUSALS = new Set(["honeypot", "too_fast", "botid"]);

/**
 * Pure: may the message go on to GoHighLevel and the email? TTR OS first (TTR-5054): only a lead goes on; a pitch or scam
 * (not_customer) and a bot refusal stop here. When TTR OS can't say (down, slow, a misconfigured secret, a rate limit),
 * it goes on anyway, so a real visitor is never lost.
 */
export function goesOn(a: TtrOsAnswer | null): boolean {
  if (!a) return true;
  if (a.result === "not_customer") return false;
  if (a.result === "refused") return !BOT_REFUSALS.has(a.reason);
  return true;
}
