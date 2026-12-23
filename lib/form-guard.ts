import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Spam protection for the website forms (TTR-2337). It adds nothing a visitor sees, unless a message is
 * stopped. Server side, in order: honeypot, signed form token (also gives the time from page load),
 * content checks, per-IP rate limit. Two outcomes besides letting a submission through:
 *
 * - blocked: almost surely spam or a bot. It is not delivered, and the route tells the sender so and gives the
 *   phone number, because now and then the sender is a real patient.
 * - marked: it might be spam. It is delivered, with the tag "possible-spam".
 *
 * Each is logged as one "[form-guard]" line (no message text, no email, no phone, no raw IP), so the
 * counts can be read from the Vercel logs.
 */

type Env = Record<string, string | undefined>;

export const MIN_SECONDS = 3;
export const TOKEN_TTL_SECONDS = 3 * 3600;
/** A token this old is no sleeping phone any more, but one that a bot keeps using. */
export const TOKEN_DEAD_SECONDS = 7 * 24 * 3600;
/** A family, an office or a phone network shares one address, so this only stops a flood. */
export const RATE_LIMIT = 10;
export const RATE_WINDOW_MS = 3600 * 1000;
export const MAX_LENGTH = 10_000;

export type BlockReason = "honeypot" | "no_token" | "bad_token" | "too_fast" | "bad_email" | "message_too_long" | "spam_words" | "bot_pattern" | "rate_limit";
export type SuspectReason = "expired_token" | "bad_name" | "bad_phone" | "link_in_text" | "spam_words" | "bot_pattern";
export type Verdict = { action: "block"; reason: BlockReason } | { action: "mark"; reason: SuspectReason } | null;

const block = (reason: BlockReason): Verdict => ({ action: "block", reason });
const mark = (reason: SuspectReason): Verdict => ({ action: "mark", reason });

/**
 * Key for the token signature. FORM_TOKEN_SECRET is the one meant for this; until it is set, a key is
 * derived (domain-separated) from a secret the site already has. With none, the token and time checks
 * are skipped (and said so in the log) rather than turning real patients away.
 */
function secret(env: Env = process.env) {
  const base = [env.FORM_TOKEN_SECRET, env.SANITY_REVALIDATE_SECRET, env.PREVIEW_SECRET, env.RECAPTCHA_SECRET_KEY].map((v) => v?.trim()).find(Boolean);
  return base ? createHmac("sha256", base).update("ttr-form-token-v1").digest() : null;
}

export function tokenConfigured(env: Env = process.env) {
  return secret(env) !== null;
}

const sign = (key: Buffer, body: string) => createHmac("sha256", key).update(body).digest("base64url");

/** "<issued-at seconds>.<random>.<signature>" */
export function issueToken(now = Date.now(), env: Env = process.env): string | null {
  const key = secret(env);
  if (!key) return null;
  const body = `${Math.floor(now / 1000)}.${randomBytes(9).toString("base64url")}`;
  return `${body}.${sign(key, body)}`;
}

export function checkToken(token: string, now = Date.now(), env: Env = process.env): "ok" | "bad_token" | "expired_token" | "too_fast" {
  const key = secret(env);
  const parts = token.split(".");
  if (!key || parts.length !== 3 || !/^\d{9,11}$/.test(parts[0])) return "bad_token";
  const want = Buffer.from(sign(key, `${parts[0]}.${parts[1]}`));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return "bad_token";
  const age = now / 1000 - Number(parts[0]);
  if (age < MIN_SECONDS) return "too_fast"; // includes a token dated in the future
  if (age > TOKEN_DEAD_SECONDS) return "bad_token";
  if (age > TOKEN_TTL_SECONDS) return "expired_token";
  return "ok";
}

// ---- Content checks -------------------------------------------------------------------------

/** Whole words in any script: \b takes the é of "spécialisé" for the edge of a word. */
const words = (...w: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${w.join("|")})(?![\\p{L}\\p{N}])`, "giu");
const has = (re: RegExp, s: string) => s.search(re) >= 0;
/** How many different phrases of a list a text holds. */
const count = (re: RegExp, s: string) => new Set(s.toLowerCase().match(re)).size;

const OWN_SITE = /(?:https?:\/\/)?(?:www\.)?idealdentalsolutions\.com(?![\w-]|\.\w)[^\s,;)]*/gi;
/** A web address, with or without https. Not an email address, nor the places where patients say they found the practice. */
const LINK = /[Hh][Tt]{2}[Pp][Ss]?:\/\/|[Ff]tp:|[Ww]{3}\.|\bt\.me\/|\bbit\.ly|(?<![@\w.-])(?!(?:gmail|yahoo|hotmail|outlook|icloud|aol|google|yelp|zocdoc|healthgrades|facebook|instagram)\.com\b)[a-z0-9][a-z0-9.-]*\.(?:com|net|org|info|biz|xyz|click|link|vip|ru|cn|io|cc|buzz|icu|club)\b/;
/** Blocked on their own. A phrase that a patient could write in any sentence belongs in PITCH. */
const SPAM = words("backlinks?", "usdt", "(?:buy|cheap) (?:viagra|cialis)", "replica watch(?:es)?", "adult dating", "sexy girls", "free spins", "forex account", "trading (?:ro)?bot", "real instagram followers");
/** Words of sales pitches and scams that patients use too ("I work in digital marketing"): one alone only marks. */
const PITCH = words(
  "seo", "search engine optimi[sz]ation", "rank(?:ed|ing)? (?:higher|#\\s?1)", "rank your website", "(?:first page of|page one of|rank(?:ed|ing)? on) google", "google rankings?", "guest post(?:s|ing)?", "link building",
  "web\\s?(?:site)?\\s?(?:design(?:er)?|develop(?:er|ment)|redesign)", "app development", "digital marketing", "social media (?:marketing|management)", "lead generation", "explainer videos?",
  "white.label", "paid test", "resellers?", "cold emails?", "crypto(?:currency)?", "bitcoin", "btc", "forex", "casino", "porn", "escorts", "(?:business|payday|unsecured) (?:loans?|funding)", "loan offer", "working capital", "no collateral",
  "investment opportunit(?:y|ies)", "business proposal", "email list of", "hacked your (?:web)?site", "(?:earn|make) (?:money|\\$?\\s?\\d+)", "free money", "click here", "weight loss (?:pills?|supplements?)",
);
/** How sellers put it. Patients write one of these now and then, so one alone does nothing. */
const OFFER = words(
  "we (?:offer|provide|speciali[sz]e)", "(?:our|my) (?:services|agency|portfolio)", "i speciali[sz]e", "(?:i|we) (?:can|will|could) (?:offer you|get you|improve your|increase your|boost your)", "we (?:can|will|could) help you",
  "(?:increase|improve|boost|grow|redesign) your", "(?:noticed|came across|looking at) your (?:web)?site", "sign up (?:now|today)", "welcome bonus", "free (?:seo )?audit", "act now", "quick chat", "live demo",
  "for agencies", "freelance(?:r)?", "outsourc(?:e|ed|ing)", "offshore", "partnership opportunit(?:y|ies)", "(?:message|text|contact) us on (?:whatsapp|telegram)",
);
/** What patients write about themselves or their family, and sellers hardly ever do. Beside it, one PITCH word or a link (a photo of the tooth) says nothing. */
const PATIENT = words(
  "my (?:\\p{L}+ ){0,2}(?:tooth|teeth|molars?|gums?|crowns?|bridge|implants?|veneers?|fillings?|dentures?|retainers?|braces|invisalign|x-?rays?|smile|jaw|mouth|appointment|appt|cleaning|visit|insurance|dentist|orthodontist|periodontist)",
  "my (?:son|daughter|kids?|child|children|husband|wife|partner|mom|mother|dad|father)", "(?:broken|chipped|cracked|loose|front|wisdom) (?:tooth|teeth|molar|crown|filling)", "(?:tooth|teeth) (?:hurts?|aches?|is|are|broke|fell)", "toothache", "in (?:a lot of )?pain",
  "i(?: (?:need|have|had|want|would like)|['’]?d like) (?:an? )?(?:\\p{L}+ ){0,2}(?:appointment|appt|cleaning|check-?up|exam|consultation|crowns?|dentures?|root canal)",
  "me duelen?", "mi (?:hij[oa]|espos[oa]|mam[aá]|pap[aá]|muela|diente|cita|seguro)",
);
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
/** Link markup and template code. */
const MARKUP = /<(?:a\s+href|\/a>|\/?(?:script|iframe|img|html|body)\b)|\[(?:url|link)=|\[\/(?:url|link)\]|\$\{|\{\{/i;
/** Codes that the landing pages copy from the ad's address: "utm_source=chatgpt.com" is not a link in a message. */
const AD_CODE = /^(?:gclid|gbraid|wbraid|utm_\w+)$/;

type Fields = Record<string, string>;
const find = (f: Fields, re: RegExp) => Object.keys(f).find((k) => re.test(k));

/** Content checks on the fields as the route labels them (Full Name, Email Address, Phone Number, Comments ...). */
export function checkContent(f: Fields): Verdict {
  const entries = Object.entries(f);
  if (entries.flat().join("\n").length > MAX_LENGTH) return block("message_too_long");
  if (entries.length > 30) return block("bot_pattern");
  const name = f[find(f, /^(full[ _])?name$/i) ?? ""]?.trim();
  const email = f[find(f, /e-?mail/i) ?? ""]?.trim();
  const phone = f[find(f, /phone/i) ?? ""]?.trim();
  const join = (use: (key: string) => boolean) => entries.filter(([k]) => use(k)).map(([, v]) => v).join("\n").replace(OWN_SITE, " ").replace(/\s+/g, " ");
  const typed = join((k) => !AD_CODE.test(k));
  // Not the name or email: Seo is a Korean family name.
  const message = join((k) => !AD_CODE.test(k) && !/^(full[ _])?name$|e-?mail|phone/i.test(k));

  if (email !== undefined && (email.length > 254 || !EMAIL.test(email))) return block("bad_email");
  if (MARKUP.test(typed)) return block("bot_pattern");
  if (has(SPAM, typed) || LINK.test(name ?? "")) return block("spam_words");
  const link = LINK.test(message);
  const patient = has(PATIENT, message);
  const pitch = count(PITCH, message);
  const offer = count(OFFER, message);
  if (pitch && offer && !patient && pitch + offer + (link ? 1 : 0) >= 3) return block("spam_words");

  if (pitch + offer >= 2 || (pitch && !patient)) return mark("spam_words");
  if ((link && !patient) || LINK.test(phone ?? "") || /https?:\/\//i.test(join((k) => AD_CODE.test(k)))) return mark("link_in_text");
  if (/([\p{L}\p{N}])\1{19,}/u.test(message)) return mark("bot_pattern");
  if (name !== undefined && (name.length > 100 || /\d{3}|[@<>\\{}[\]|=]/.test(name) || !/\p{L}/u.test(name))) return mark("bad_name");
  if (phone !== undefined) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || /^(\d)\1+$/.test(digits)) return mark("bad_phone");
  }
  return null;
}

// ---- Rate limit -----------------------------------------------------------------------------
// In memory: each Vercel instance counts for itself, so the real ceiling can be higher when traffic
// is spread over several instances. Good against a bot hammering the form; a shared store
// (Vercel KV / Upstash) would make it exact.

const hits = new Map<string, number[]>();

/** Records one submission for this key and says whether it is over the limit. */
export function rateLimited(key: string, now = Date.now(), limit = RATE_LIMIT) {
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  const recent = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export function resetRateLimit() {
  hits.clear();
}

export function clientIp(h: Headers) {
  return (h.get("x-vercel-forwarded-for") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "").trim();
}

const ipHash = (ip: string) => (ip ? createHash("sha256").update(`ttr-ip:${ip}`).digest("hex").slice(0, 10) : "none");

// ---- Entry point ----------------------------------------------------------------------------

export type GuardInput = {
  fields: Fields;
  honeypot: string;
  token: string;
  ip: string;
  form: string;
  now?: number;
  env?: Env;
};

let warnedNoSecret = false;

/** Says what to do with a submission: block it, deliver it marked, or (null) let it through. Logs the first two. */
export function guardSubmission(i: GuardInput): Verdict {
  const now = i.now ?? Date.now();
  const env = i.env ?? process.env;
  let verdict: Verdict = null;
  if (i.honeypot.trim()) verdict = block("honeypot");
  else if (tokenConfigured(env)) {
    const t = i.token ? checkToken(i.token, now, env) : "no_token";
    // A stale token is still ours: the page slept, on a phone overnight for example, and missed the refresh.
    if (t !== "ok") verdict = t === "expired_token" ? mark(t) : block(t);
  } else if (!warnedNoSecret) {
    warnedNoSecret = true;
    console.warn("[form-guard] no FORM_TOKEN_SECRET (or other site secret) is set: token and minimum-time checks are off");
  }
  if (verdict?.action !== "block") {
    const content = checkContent(i.fields);
    if (content?.action === "block") verdict = content;
    else if (rateLimited(ipHash(i.ip), now)) verdict = block("rate_limit");
    else verdict ??= content;
  }
  if (verdict) console.warn(`[form-guard] ${verdict.action === "block" ? "blocked" : "marked"} reason=${verdict.reason} form=${JSON.stringify(i.form)} ip=${ipHash(i.ip)}`);
  return verdict;
}
