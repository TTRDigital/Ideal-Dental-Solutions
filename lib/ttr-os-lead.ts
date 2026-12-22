import { createHmac } from "node:crypto";

/*
 * The lead's copy for TTR OS, sent by the server and signed (TTR-4674; the TTR OS form contract, TTR-4129).
 *
 * Until now TTR OS got this site's leads only from the tracker in the visitor's browser, which can't be signed and which TTR OS
 * answers with an empty 204 whether it kept the lead or not. Now the form route (/wp-admin/admin-ajax.php) sends the copy itself
 * through deliverLead (lib/lead.ts), next to GoHighLevel (unchanged), and the forms carry data-ttr-skip so the tracker doesn't send a
 * second one (lib/site/form-guard-html.ts, lib/site/landing-emergency.ts). The fields are the form's labels (f_Name, f_Phone ...),
 * plus the page (p), the visit's landing address with its ad codes (u) and referrer (r), which the forms carry as ttr_u and ttr_r.
 *
 * Signed with TTR_FORM_SECRET (server only, in Vercel; made in TTR OS under Ideal Dental Solutions > Integrations > Form secret): the
 * body also carries ttr_bot=unknown (no BotID here; TTR OS keeps such a lead, tagged "unverified"), ttr_ip (the visitor) and ttr_ts
 * (now), and x-ttr-signature is the lowercase hex HMAC-SHA256 of the exact body. TTR OS then answers JSON, and only 200 with ok=true
 * means it kept the lead. Without the secret the copy goes unsigned and any 2xx counts. The site's own spam checks (form guard,
 * honeypot, reCAPTCHA) stay in the route: no honeypot or timing is sent, so TTR OS doesn't judge them again.
 *
 * Only node:crypto is imported, so `node --test` runs it (tests/ttr-os-lead.test.ts).
 */

/** The site's public TTR OS key, the tracker's (lib/site/tracking.ts TTR_SITE_ID). NEXT_PUBLIC_TTR_SITE_KEY overrides it; "off" turns the copy off. */
export const DEFAULT_SITE_KEY = "H1QeRbEKxfQo2axph4VByw";
export function siteKey(env: Record<string, string | undefined> = process.env): string {
  const v = (env.NEXT_PUBLIC_TTR_SITE_KEY ?? "").trim();
  return v === "off" ? "" : v || DEFAULT_SITE_KEY;
}
export const osUrl = (env: Record<string, string | undefined> = process.env) =>
  ((env.TTR_OS_URL ?? "").trim() || "https://portal.ttrdigitalmarketing.com").replace(/\/$/, "");
export const formSecret = (env: Record<string, string | undefined> = process.env) => (env.TTR_FORM_SECRET ?? "").trim();

/** TTR OS reads at most this many characters of a body and checks the signature on what it read; it keeps 40 fields of 2,000 characters. */
export const MAX_BODY = 60_000, MAX_FIELD = 2_000, MAX_FIELDS = 40;

/** Who sent the form: their address and browser, and the visit's landing address and referrer (from the form's ttr_u and ttr_r). */
export type Visitor = { ip: string; userAgent: string; landing?: string; referrer?: string };
export type OsLead = { form: string; fields: Record<string, string>; page: string };

const ORIGIN = "https://idealdentalsolutions.com";
const pathOf = (url: string) => { try { return new URL(url || "/", ORIGIN).pathname; } catch { return "/"; } };

/** The fields TTR OS gets: k, p, r, u and the form's labelled fields as f_<label> (honeypots left out), plus f_form. */
export function osFields(lead: OsLead, key: string, v: Visitor): URLSearchParams {
  const b = new URLSearchParams({ k: key, p: pathOf(lead.page), r: (v.referrer || "").slice(0, 1000), u: (v.landing || lead.page || "").slice(0, 1000) });
  let n = 0;
  for (const [label, value] of Object.entries(lead.fields)) {
    if (!value || /honeypot/i.test(label) || n >= MAX_FIELDS - 1) continue;
    b.set(`f_${label.slice(0, 80)}`, value.slice(0, MAX_FIELD)); n++;
  }
  if (lead.form) b.set("f_form", lead.form.slice(0, 200));
  return b;
}

/** The exact string to send and sign: the fields plus ttr_bot, ttr_ip and ttr_ts, cut to fit what TTR OS reads so the whole body is signed. */
export function signedBody(base: URLSearchParams, visitorIp: string, now: number = Date.now()): string {
  const entries = [...base].map(([k, v]): [string, string] => [k, v.slice(0, MAX_FIELD)]);
  entries.push(["ttr_bot", "unknown"], ["ttr_ip", visitorIp.split(",")[0].trim().slice(0, 64)], ["ttr_ts", String(now)]);
  let body = new URLSearchParams(entries).toString();
  while (body.length > MAX_BODY - 1_000) {
    let longest = 0;
    for (let i = 1; i < entries.length; i++) if (entries[i][1].length > entries[longest][1].length) longest = i;
    if (entries[longest][1].length < 16) break;
    entries[longest][1] = entries[longest][1].slice(0, Math.floor(entries[longest][1].length / 2));
    body = new URLSearchParams(entries).toString();
  }
  return body;
}

/** x-ttr-signature: lowercase hex HMAC-SHA256 of the raw body, keyed with the form secret. */
export const signature = (rawBody: string, secret: string) => createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

const word = (v: unknown) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/i.test(v) ? v : undefined);

/** Kept: signed, only 200 with ok=true; unsigned, any 2xx. retry: 5xx or 429. The reason carries TTR OS's words only, never the visitor's details. */
export function readAnswer(status: number, json: unknown, signed: boolean): { kept: boolean; retry: boolean; why: string } {
  const j = json && typeof json === "object" ? (json as Record<string, unknown>) : {};
  const kept = signed ? status === 200 && j.ok === true : status >= 200 && status < 300;
  const words = [word(j.outcome) && `outcome ${word(j.outcome)}`, word(j.reason) && `reason ${word(j.reason)}`].filter(Boolean).join(", ");
  return { kept, retry: status >= 500 || status === 429, why: kept ? "" : `TTR OS answered ${status}${words ? ` (${words})` : ""}${signed ? "" : " to an unsigned send"}` };
}

/** The request to send: signed when the form secret is set, otherwise unsigned. */
export function prepareOsSend(lead: OsLead, v: Visitor, env: Record<string, string | undefined> = process.env, now: number = Date.now()) {
  const fields = osFields(lead, siteKey(env), v), secret = formSecret(env);
  const ip = v.ip && v.ip !== "unknown" ? v.ip.split(",")[0].trim() : "";
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
    "User-Agent": v.userAgent || "Mozilla/5.0 (idealdentalsolutions.com form)",
    Origin: ORIGIN,
    ...(ip ? { "X-Forwarded-For": ip } : {}),
  };
  const body = secret ? signedBody(fields, ip, now) : fields.toString();
  if (secret) headers["x-ttr-signature"] = signature(body, secret);
  return { url: `${osUrl(env)}/api/site/form`, headers, body, signed: !!secret };
}
