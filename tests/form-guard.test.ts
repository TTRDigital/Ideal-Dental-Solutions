import test from "node:test";
import assert from "node:assert/strict";
import { checkContent, checkToken, guardSubmission, issueToken, resetRateLimit, MIN_SECONDS, TOKEN_TTL_SECONDS } from "../lib/form-guard.ts";
type Env = Record<string, string | undefined>;
import { VISIT_SCRIPT, withFormGuard } from "../lib/site/form-guard-html.ts";

const env = { FORM_TOKEN_SECRET: "test-secret-not-real" } as Env;
const T0 = 1_800_000_000_000;
const patient = {
  "Full Name": "Maria Gonzalez",
  "Email Address": "maria.gonzalez@example.org",
  "Phone Number": "(703) 555-0142",
  "Preferred Callback Time": "Morning",
  Comments: "I'd like a cleaning and a check-up for my son, he is 8. Thank you!",
};
const submit = (over: Partial<Parameters<typeof guardSubmission>[0]> = {}) =>
  guardSubmission({ fields: patient, honeypot: "", token: issueToken(T0, env)!, ip: "203.0.113.7", form: "t", now: T0 + 10_000, env, ...over });

test.beforeEach(() => resetRateLimit());

test("a normal patient submission goes through", () => assert.equal(submit(), null));
test("a patient with no comments and a plain number goes through", () =>
  assert.equal(submit({ fields: { "Full Name": "Li Wei", "Email Address": "li@gmail.com", "Phone Number": "7035550142", "Preferred Callback Time": "Evening", Comments: "" } }), null));
test("accented and Spanish text goes through", () =>
  assert.equal(submit({ fields: { ...patient, "Full Name": "José Peña", Comments: "Necesito una cita para limpieza dental, gracias." } }), null));

test("patients writing in Persian, Arabic, Korean and Chinese go through", () => {
  const msgs: [string, string][] = [
    ["سارا احمدی", "سلام، برای تمیز کردن دندان و معاینه وقت می‌خواهم. ممنون"],
    ["محمد العلي", "مرحبا، أريد حجز موعد لفحص الأسنان وتنظيفها. شكرا"],
    ["김민준", "안녕하세요, 치아 검진과 스케일링 예약을 하고 싶습니다. 감사합니다"],
    ["李伟", "您好，我想预约洗牙和牙齿检查，谢谢。"],
  ];
  msgs.forEach(([name, text], n) => assert.equal(submit({ ip: `192.0.2.${n + 1}`, fields: { ...patient, "Full Name": name, Comments: text } }), null, name));
});

const blocked = (reason: string) => ({ action: "block", reason });
const marked = (reason: string) => ({ action: "mark", reason });
const say = (Comments: string) => checkContent({ ...patient, Comments });

test("honeypot filled is blocked", () => assert.deepEqual(submit({ honeypot: "http://x" }), blocked("honeypot")));
test("missing token is blocked", () => assert.deepEqual(submit({ token: "" }), blocked("no_token")));
test("forged token is blocked", () => assert.deepEqual(submit({ token: "1800000000.abc.forged" }), blocked("bad_token")));
test("token signed with another secret is blocked", () => assert.deepEqual(submit({ token: issueToken(T0, { FORM_TOKEN_SECRET: "other" } as Env)! }), blocked("bad_token")));
test("submit under 3 seconds is blocked", () => assert.deepEqual(submit({ now: T0 + (MIN_SECONDS - 1) * 1000 }), blocked("too_fast")));
test("submit at 3 seconds is allowed", () => assert.equal(submit({ now: T0 + MIN_SECONDS * 1000 }), null));
test("a page left open for hours still delivers, marked", () => {
  const now = T0 + (TOKEN_TTL_SECONDS + 5) * 1000;
  assert.equal(checkToken(issueToken(T0, env)!, now, env), "expired_token");
  assert.deepEqual(submit({ now }), marked("expired_token"));
  assert.deepEqual(submit({ now: T0 + 8 * 24 * 3600 * 1000 }), blocked("bad_token"));
  assert.deepEqual(submit({ now, fields: { ...patient, Comments: "We offer SEO and backlinks to rank higher" } }), blocked("spam_words"));
});
test("without any secret the token checks are off but content checks still run", () => {
  const none = {} as Env;
  assert.equal(submit({ env: none, token: "" }), null);
  assert.deepEqual(submit({ env: none, token: "", fields: { ...patient, Comments: "visit https://spam.example" } }), marked("link_in_text"));
});

// Made-up examples. The old filter answered most of these "thank you" and threw them away.
test("what a patient might write goes through unmarked", () => {
  for (const c of [
    "Please send the reminders to my husband too, dan.burke@example.com, he keeps the calendar.",
    "Chipped my front tooth playing hockey, I took some pics: https://photos.example.com/a/tooth",
    "My periodontist, www.oldmillperio.example.com, wants the crown done before he goes on.",
    "I found your practice on zocdoc.com, do you take Delta Dental? My tooth hurts.",
    "I haven't been to a dentist in nine years and I'm nervous. ".repeat(60),
    "How much is a crown without insurance? Do you offer financing, or a free consultation?",
    "I saw your posting for a dental assistant. I have four years of experience. Could we have a quick chat?",
    "Yesterday.Thanks, I can come in Monday.",
    "My tooth hurts. Do I need to buy pills for the swelling before Thursday?",
    "I take Viagra and a blood thinner, is the anesthetic safe?",
    "I was looking at your website. Can I get a free quote for veneers?",
    "The forms on www.idealdentalsolutions.com/forms/ won't open.",
    "The link expired, please text me back links to both forms.",
    "Me duele una muela, aquí está la foto: https://photos.example.com/x",
    "I'd like a cleaning next week. I'm a web developer in Tysons, any day works.",
    "It hurtsssssssssss",
    "We need to make 2 appointments. I can make 10:30 on any weekday.",
  ])
    assert.equal(say(c), null, c.slice(0, 60));
  assert.equal(checkContent({ ...patient, "Phone Number": "703-555-0122 ext 418 (work, after 9)" }), null);
  for (const n of ["Seo Yeon Park", "Ana Ruiz (mom of Leo, 8)"]) assert.equal(checkContent({ ...patient, "Full Name": n }), null, n);
});
test("the ad codes that a landing page adds are not read as a message", () =>
  assert.equal(checkContent({ ...patient, utm_source: "chatgpt.com", utm_campaign: "{{campaign.name}}", utm_term: "seo", gclid: "x".repeat(60) }), null));
test("doubtful messages are delivered, marked", () => {
  assert.deepEqual(say("see https://spam.example/x"), marked("link_in_text"));
  assert.deepEqual(say("have a look at cheap-deals.net"), marked("link_in_text"));
  assert.deepEqual(say("I work in digital marketing and need a cleaning."), marked("spam_words"));
  // Each has a seller's word and a seller's phrase, and an honest sender.
  for (const c of [
    "I came across your website on the first page of Google. Are you taking new patients?",
    "I was looking at your website and when I click here to schedule nothing happens. Can someone call me?",
    "I'm a web developer and work from home. Do you take Cigna, and how much is whitening?",
    "I ran social media marketing for my last practice and I can help you with the phones too.",
    "I work in digital marketing and just got new insurance. Can I sign up today as a new patient?",
    "Do you take bitcoin? I'd like a free quote for two implants.",
    "I came across your website. I work freelance, so I can make 10:30 any weekday.",
    "I came across your website. I'm a freelance hygienist, could we have a quick chat about Saturdays?",
  ])
    assert.deepEqual(say(c), marked("spam_words"), c);
  assert.deepEqual(say("I came across your website. We can help you fix what keeps new patients away. Open to a quick chat?"), marked("spam_words"));
  assert.deepEqual(say("Www.cheapmeds.example"), marked("link_in_text"));
  assert.deepEqual(checkContent({ ...patient, "Phone Number": "7035550142 https://spam.example" }), marked("link_in_text"));
  assert.deepEqual(say("a".repeat(30)), marked("bot_pattern"));
  assert.deepEqual(checkContent({ ...patient, "Full Name": "Win $1000 now 123" }), marked("bad_name"));
  assert.deepEqual(checkContent({ ...patient, "Phone Number": "12" }), marked("bad_phone"));
  assert.deepEqual(checkContent({ ...patient, "Phone Number": "000000000000" }), marked("bad_phone"));
});
test("clear spam is blocked", () => {
  for (const c of [
    "We offer SEO and backlinks to rank higher",
    "Привет, предлагаем backlinks для сайта",
    "I'm a developer doing white-label builds for agencies. Happy to start with a paid test.",
    "I came across your website. We can help you reach\r\nthe first page of Google.",
    "Our crypto trading bot turns $250 into $4,870",
  ])
    assert.deepEqual(say(c), blocked("spam_words"), c);
  assert.deepEqual(say("<a href=x>hi</a>"), blocked("bot_pattern"));
  assert.deepEqual(say("[url=x]hi[/url]"), blocked("bot_pattern"));
  for (const n of ["www.seo-deals.net", "Backlinks Casino Deals"]) assert.deepEqual(checkContent({ ...patient, "Full Name": n }), blocked("spam_words"), n);
  assert.deepEqual(checkContent({ ...patient, "Email Address": "not-an-email" }), blocked("bad_email"));
  assert.deepEqual(say("word ".repeat(2500)), blocked("message_too_long"));
});

test("per-IP limit: ten people behind one address in an hour, not eleven", () => {
  for (let i = 0; i < 10; i++) assert.equal(submit(), null);
  assert.deepEqual(submit(), blocked("rate_limit"));
  assert.equal(submit({ ip: "198.51.100.9" }), null);
  assert.equal(submit({ now: T0 + 2 * 3600 * 1000, token: issueToken(T0 + 3600 * 1000, env)! }), null);
});

test("blocked and marked submissions are logged without personal details", () => {
  const lines: string[] = [];
  const orig = console.warn;
  console.warn = (m: string) => lines.push(m);
  try {
    submit({ honeypot: "x" });
    submit({ fields: { ...patient, "Phone Number": "12" } });
  } finally {
    console.warn = orig;
  }
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^\[form-guard\] blocked reason=honeypot/);
  assert.match(lines[1], /^\[form-guard\] marked reason=bad_phone/);
  assert.doesNotMatch(lines.join(), /203\.0\.113\.7|maria/i);
});

test("page markup gets the hidden fields and the token script, once per form", () => {
  const html = '<body><form class="elementor-form" method="post" name="Contact Form"><input name="post_id"></form></body>';
  const out = withFormGuard(html);
  assert.match(out, /name="ttr_ft"/);
  assert.match(out, /name="website_url"[^>]*tabindex="-1"/);
  assert.match(out, /\/api\/form-token\//);
  assert.equal(withFormGuard("<body>no form</body>"), "<body>no form</body>");
});

/** Runs VISIT_SCRIPT on a page at `href`, with the tab's session storage `store` (null: blocked). */
function visit(href: string, referrer: string, store: Map<string, string> | null) {
  const inputs: Record<string, { value: string }> = { ttr_r: { value: "" }, ttr_u: { value: "" } };
  const document = { referrer, readyState: "complete", addEventListener() {}, querySelectorAll: (q: string) => [inputs[/name=(\w+)/.exec(q)![1]]] };
  const sessionStorage = store ? { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } : { getItem() { throw new Error("blocked"); }, setItem() {} };
  new Function("document", "location", "sessionStorage", VISIT_SCRIPT)(document, { href, search: new URL(href).search }, sessionStorage);
  return [inputs.ttr_r.value, inputs.ttr_u.value];
}

test("where the visit came from (TTR-6106): every page notes it once in the head; the form carries it in ttr_r and ttr_u", () => {
  const out = withFormGuard('<html><head></head><body><form class="elementor-form" method="post"><input name="post_id"></form></body></html>');
  assert.match(out, /<input type="hidden" name="ttr_r" value=""><input type="hidden" name="ttr_u" value="">/);
  assert.equal(out.split('id="ttr-form-visit"').length, 2);
  assert.match(withFormGuard("<html><head></head><body>no form</body></html>"), /id="ttr-form-visit"/, "pages without a form note the visit too");
  const tab = new Map<string, string>();
  assert.deepEqual(visit("https://idealdentalsolutions.com/?gclid=abc", "https://www.google.com/", tab), ["https://www.google.com/", "https://idealdentalsolutions.com/?gclid=abc"]);
  assert.deepEqual(visit("https://idealdentalsolutions.com/appointment/", "https://idealdentalsolutions.com/", tab), ["https://www.google.com/", "https://idealdentalsolutions.com/?gclid=abc"], "a later page keeps the first one");
  assert.deepEqual(visit("https://idealdentalsolutions.com/x/?utm_source=fb", "https://l.facebook.com/", tab), ["https://l.facebook.com/", "https://idealdentalsolutions.com/x/?utm_source=fb"], "new codes start again");
  assert.deepEqual(visit("https://idealdentalsolutions.com/appointment/", "https://idealdentalsolutions.com/", null), ["https://idealdentalsolutions.com/", "https://idealdentalsolutions.com/appointment/"], "no storage: the page's own");
});
