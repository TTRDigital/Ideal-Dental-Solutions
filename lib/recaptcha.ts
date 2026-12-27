/**
 * Google reCAPTCHA v2, the visible "I'm not a robot" checkbox, on the appointment form. Elementor's form
 * script draws it; the visitor ticks it (Google may ask for an image challenge) and the token is sent with
 * the form as g-recaptcha-response. The server checks the token with Google and only delivers the lead if
 * Google confirms it for this site (see judgeRecaptcha).
 *
 * Keys: Ideal Dental Solutions' checkbox site key is built in (it is public by design); the secret is
 * never in the code: the server check runs once RECAPTCHA_SECRET_KEY is set in Vercel. Ticks are accepted
 * from the hosts in RECAPTCHA_HOSTNAMES; each must also be listed under the key's domains in the reCAPTCHA
 * admin console, or Google shows "Invalid domain" there. RECAPTCHA_SITE_KEY overrides the site key; "off" removes
 * reCAPTCHA from the page and turns the server check off.
 *
 * Only an answer from Google can refuse a message for good. When the box can't give one (an ad blocker or an office
 * network stops it, or it never answers), the message is delivered marked "not-verified": see RECAPTCHA_UNANSWERED.
 */

const DEFAULT_SITE_KEY = "6Le8tSguAAAAAEPtlyu5mntgQIQD43g-H92mgeZW";

/** A score-based (v3) token made for another action is refused; checkbox tokens carry no action. */
export const RECAPTCHA_ACTION = "appointment";
/** Score threshold for score-based (v3) tokens; checkbox tokens carry no score. */
export const RECAPTCHA_MIN_SCORE = 0.5;
/** Hosts the key is registered for. A token issued on any other host is refused. */
export const RECAPTCHA_HOSTNAMES = ["idealdentalsolutions.com", "www.idealdentalsolutions.com", "ideal-dental-solutions.vercel.app"];

type Env = Record<string, string | undefined>;

const off = (v?: string) => /^(off|false|0|none)$/i.test(v?.trim() || "");

/** Site key printed in the page, or "" when reCAPTCHA is turned off. */
export function recaptchaSiteKey(env: Env = process.env): string {
  if (off(env.RECAPTCHA_SITE_KEY)) return "";
  return env.RECAPTCHA_SITE_KEY?.trim() || DEFAULT_SITE_KEY;
}

/** Secret for the server check (RECAPTCHA_SECRET_KEY), or "" when not set or reCAPTCHA is off. */
export function recaptchaSecret(env: Env = process.env): string {
  if (off(env.RECAPTCHA_SITE_KEY) || off(env.RECAPTCHA_SECRET_KEY)) return "";
  return env.RECAPTCHA_SECRET_KEY?.trim() || "";
}

export type SiteVerify = { success?: boolean; score?: number; action?: string; hostname?: string; "error-codes"?: string[] };

/** Why Google's answer is not good enough, or null when the submission passes. */
export function judgeRecaptcha(r: SiteVerify): string | null {
  if (!r.success) return `failed:${(r["error-codes"] || []).join(",") || "unknown"}`;
  if (r.action && r.action !== RECAPTCHA_ACTION) return `wrong_action:${r.action}`;
  if (r.hostname && !RECAPTCHA_HOSTNAMES.includes(r.hostname)) return `wrong_host:${r.hostname}`;
  if (typeof r.score === "number" && r.score < RECAPTCHA_MIN_SCORE) return `low_score:${r.score}`;
  return null;
}

/** How long after the first touch of the form a missing box counts as blocked, and how soon a second press counts as one. */
const BOX_WAIT_MS = 8000;
const PRESS_AGAIN_MS = 3000;

/** What a visitor without a tick reads the first time: the next press goes through (see RECAPTCHA_UNANSWERED). */
export const RECAPTCHA_ASK =
  "Your message was not sent yet. Please tick “I'm not a robot” and send it again. If the box is missing or does not work, just press the button again, or call us at (703) 442-0442.";

/**
 * In the page: says in the hidden field ttr_rc why a message comes without a token, so that a visitor whose box can't
 * work isn't asked for a tick for ever.
 * - "no_box": Google has drawn no box, long after the visitor first touched the form.
 * - "no_answer": a second press without a tick. The first one is answered with RECAPTCHA_ASK.
 * - "works": the box has given a token on this page before, so it can again. Then only a new tick will do.
 * It listens on document: after the script that holds early presses (on window, lib/site/form-guard-html.ts), and
 * before the forms' own handlers. A program can claim the same, but the checks in lib/form-guard.ts still apply to it.
 */
export const RECAPTCHA_UNANSWERED =
  `<script>(function(){var touched=0,asked=0,works=false;` +
  `["focusin","pointerdown"].forEach(function(t){document.addEventListener(t,function(e){if(!touched&&e.target.closest&&e.target.closest("form"))touched=Date.now()},{passive:true})});` +
  `document.addEventListener("submit",function(e){var f=e.target,now=Date.now();if(!f.querySelector(".g-recaptcha,.elementor-g-recaptcha"))return;` +
  `var r=f.querySelector("[name=g-recaptcha-response]"),i=f.querySelector("[name=ttr_rc]");` +
  `if(!i){i=document.createElement("input");i.type="hidden";i.name="ttr_rc";f.appendChild(i)}` +
  `if(r&&r.value)works=true;` +
  `i.value=works?"works":!r&&touched&&now-touched>${BOX_WAIT_MS}?"no_box":asked&&now-asked>${PRESS_AGAIN_MS}?"no_answer":"";` +
  `if(!asked)asked=now},true)})();</script>`;

/** null: deliver as usual. "refuse": no tick yet, or Google said no. "unverified": the check could not run, so deliver it marked. */
export type RecaptchaVerdict = { action: "refuse" | "unverified"; reason: string } | null;

/**
 * Checks a token with Google. `unanswered` is what the page says when it has no token (ttr_rc, RECAPTCHA_UNANSWERED).
 * Google unreachable or our key wrong: the lead is let through, marked (a lost patient costs more than one spam lead).
 */
export async function checkRecaptcha(token: string | null, unanswered: string, ip?: string | null, env: Env = process.env): Promise<RecaptchaVerdict> {
  const secret = recaptchaSecret(env);
  if (!secret) return null;
  if (!token) return /^no_(box|answer)$/.test(unanswered) ? { action: "unverified", reason: unanswered } : { action: "refuse", reason: "missing_token" };
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", { method: "POST", body, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(String(res.status));
    const answer = (await res.json()) as SiteVerify;
    // Google rejects our key, whatever the visitor did: refusing would turn everybody away.
    if (answer["error-codes"]?.includes("invalid-input-secret")) return { action: "unverified", reason: "RECAPTCHA_SECRET_KEY_is_wrong" };
    const reason = judgeRecaptcha(answer);
    return reason ? { action: "refuse", reason } : null;
  } catch {
    return { action: "unverified", reason: "google_unreachable" };
  }
}
